#!/usr/bin/env python3
"""Automated daily flight & agency promo updater for 旅伴機票手帳 (Python stdlib only).

Free 2026 data sources supported (all optional — runs gracefully with any subset):
1. Travelpayouts Aviasales Data API v3 (`TRAVELPAYOUTS_TOKEN`): cached nonstop TWD fares.
2. SerpApi Google Flights (`SERPAPI_API_KEY`): live nonstop TWD fares with round-robin cursor.
3. Google Sheets Published CSV (`DEALS_SHEET_CSV_URL`, `PROMOS_SHEET_CSV_URL`): deals & promos.
"""

import argparse
import csv
import gzip
import io
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

TW_TZ = timezone(timedelta(hours=8))
TW_WEEKDAYS = ["一", "二", "三", "四", "五", "六", "日"]
ORIGINS = ["TPE", "TSA", "RMQ", "KHH"]

MIN_VALID_PRICE = 3000
MAX_VALID_PRICE = 80000


def taipei_today() -> date:
    return datetime.now(TW_TZ).date()


def taipei_now_iso() -> str:
    return datetime.now(TW_TZ).isoformat(timespec="seconds")


def round10(val: float) -> int:
    return int(round(val / 10.0) * 10)


def is_valid_https_url(url: str) -> bool:
    if not isinstance(url, str):
        return False
    u = url.strip()
    if not u.startswith("https://") or "example.com" in u:
        return False
    parsed = urllib.parse.urlparse(u)
    return bool(parsed.scheme == "https" and parsed.netloc and "." in parsed.netloc)


def extract_carrier_code(flight_number: str) -> str:
    m = re.match(r"^\s*([A-Z0-9]{2})", str(flight_number or "").upper())
    return m.group(1) if m else ""


def http_get_json(url: str, headers: dict | None = None, timeout: int = 20) -> dict:
    req = urllib.request.Request(url, headers=headers or {})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read()
        if resp.headers.get("Content-Encoding", "").lower() == "gzip":
            raw = gzip.decompress(raw)
        return json.loads(raw.decode("utf-8"))


def http_get_text(url: str, timeout: int = 20) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": "TW-Flight-Journal-Updater/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read()
        if resp.headers.get("Content-Encoding", "").lower() == "gzip":
            raw = gzip.decompress(raw)
        return raw.decode("utf-8-sig")


def maybe_roll_dates(
    data: dict,
    today_date: date,
    threshold_days: int = 14,
    force: bool = False,
) -> bool:
    """Shift flight depart/return dates & 7-day calendars forward when within threshold_days."""
    flights = data.get("flights", [])
    if not flights:
        return False

    meta = data.setdefault("meta", {})
    anchor_str = meta.get("defaultDepartDate") or flights[0].get("departDate", "")
    try:
        anchor_date = date.fromisoformat(anchor_str)
    except ValueError:
        return False

    if not force and (anchor_date - today_date).days >= threshold_days:
        return False

    new_depart = today_date + timedelta(days=30)
    new_depart_str = new_depart.isoformat()
    default_return_str = (new_depart + timedelta(days=5)).isoformat()

    for f in flights:
        try:
            old_dep = date.fromisoformat(f["departDate"])
            old_ret = date.fromisoformat(f["returnDate"])
            trip_days = max(1, (old_ret - old_dep).days)
        except (KeyError, ValueError):
            trip_days = 5
        f["departDate"] = new_depart_str
        f["returnDate"] = (new_depart + timedelta(days=trip_days)).isoformat()

    date_prices = data.get("datePrices", {})
    for _rk, entries in date_prices.items():
        if not isinstance(entries, list) or len(entries) != 7:
            continue
        for idx, offset in enumerate(range(-3, 4)):
            dt = new_depart + timedelta(days=offset)
            entries[idx]["date"] = dt.isoformat()
            entries[idx]["weekday"] = TW_WEEKDAYS[dt.weekday()]

    meta["defaultDepartDate"] = new_depart_str
    meta["defaultReturnDate"] = default_return_str
    return True


def reprice_flight(flight: dict, raw_new_price: float, verified_date: str) -> bool:
    """Update flight basePrice, 7-day priceHistory, offers (preserving spreads), and priceLevel."""
    new_price = round10(float(raw_new_price))
    if not (MIN_VALID_PRICE <= new_price <= MAX_VALID_PRICE):
        return False

    offers = flight.get("offers", [])
    if not offers:
        return False

    old_base = int(flight.get("basePrice") or min(o["price"] for o in offers))
    hist = [int(x) for x in flight.get("priceHistory", []) if isinstance(x, (int, float)) and x > 0]
    new_hist = (hist + [new_price])[-7:]
    while len(new_hist) < 7:
        new_hist.insert(0, new_price)
    flight["priceHistory"] = new_hist

    for o in offers:
        spread = max(0, int(o.get("price", old_base)) - old_base)
        o["price"] = min(MAX_VALID_PRICE, new_price + spread)
        o["verifiedDate"] = verified_date

    flight["basePrice"] = min(int(o["price"]) for o in offers)

    avg = sum(new_hist) / len(new_hist)
    if flight["basePrice"] <= avg * 0.96:
        flight["priceLevel"] = "low"
    elif flight["basePrice"] >= avg * 1.04:
        flight["priceLevel"] = "high"
    else:
        flight["priceLevel"] = "medium"

    return True


def fetch_travelpayouts_direct(token: str, origins: list[str], departure_month: str) -> list[dict]:
    records: list[dict] = []
    for orig in origins:
        base_params = {
            "currency": "twd",
            "origin": orig,
            "direct": "true",
            "one_way": "false",
            "sorting": "price",
            "limit": "1000",
            "market": "tw",
            "departure_at": departure_month,
        }
        qs = urllib.parse.urlencode(base_params)
        url = f"https://api.travelpayouts.com/aviasales/v3/prices_for_dates?{qs}"
        headers = {"X-Access-Token": token, "Accept-Encoding": "gzip"}
        payload = http_get_json(url, headers=headers)
        chunk = payload.get("data", []) if isinstance(payload, dict) else []
        if not chunk:
            # Fallback without month pin so cached deals across upcoming months still apply
            fallback_params = dict(base_params)
            fallback_params.pop("departure_at", None)
            url2 = f"https://api.travelpayouts.com/aviasales/v3/prices_for_dates?{urllib.parse.urlencode(fallback_params)}"
            payload2 = http_get_json(url2, headers=headers)
            chunk = payload2.get("data", []) if isinstance(payload2, dict) else []
        if isinstance(chunk, list):
            for rec in chunk:
                rec.setdefault("_queriedOrigin", orig)
            records.extend(chunk)
    return records


def apply_travelpayouts_updates(data: dict, tp_records: list[dict], verified_date: str) -> int:
    """Apply nonstop Travelpayouts v3 fares to matching (origin, destination, airlineCode) flights."""
    best_by_carrier: dict[tuple[str, str, str], int] = {}
    best_by_route_date: dict[tuple[str, str, str], int] = {}

    for rec in tp_records:
        if rec.get("transfers") != 0 or rec.get("return_transfers", 0) != 0:
            continue
        raw_price = rec.get("price")
        if not isinstance(raw_price, (int, float)):
            continue
        price = round10(float(raw_price))
        if not (MIN_VALID_PRICE <= price <= MAX_VALID_PRICE):
            continue

        orig = str(rec.get("origin_airport") or rec.get("origin") or rec.get("_queriedOrigin") or "").upper()
        dest = str(rec.get("destination_airport") or rec.get("destination") or "").upper()
        carrier = str(rec.get("airline") or "").upper()
        if not (orig and dest and carrier):
            continue

        key = (orig, dest, carrier)
        if key not in best_by_carrier or price < best_by_carrier[key]:
            best_by_carrier[key] = price

        dep_at = str(rec.get("departure_at") or "")[:10]
        if len(dep_at) == 10:
            dkey = (f"{orig}-{dest}", dep_at)
            if dkey not in best_by_route_date or price < best_by_route_date[dkey]:
                best_by_route_date[dkey] = price

    updated = 0
    for f in data.get("flights", []):
        key = (f["origin"], f["destination"], f["airlineCode"])
        if key in best_by_carrier:
            if reprice_flight(f, best_by_carrier[key], verified_date):
                updated += 1

    date_prices = data.get("datePrices", {})
    for (rk, dt_str), p in best_by_route_date.items():
        if rk in date_prices:
            for entry in date_prices[rk]:
                if entry.get("date") == dt_str:
                    entry["minPrice"] = p

    return updated


def fetch_serpapi_route(
    api_key: str,
    origin: str,
    dest: str,
    depart_date: str,
    return_date: str,
) -> dict:
    params = {
        "engine": "google_flights",
        "departure_id": origin,
        "arrival_id": dest,
        "outbound_date": depart_date,
        "return_date": return_date,
        "type": "1",
        "stops": "1",  # Nonstop only per SerpApi spec
        "currency": "TWD",
        "hl": "zh-tw",
        "gl": "tw",
        "api_key": api_key,
    }
    url = f"https://serpapi.com/search.json?{urllib.parse.urlencode(params)}"
    return http_get_json(url)


def apply_serpapi_updates(
    data: dict,
    origin: str,
    dest: str,
    payload: dict,
    verified_date: str,
) -> int:
    """Apply strictly nonstop (len(flights)==1) SerpApi Google Flights fares."""
    candidates = list(payload.get("best_flights", []) or []) + list(payload.get("other_flights", []) or [])
    best_by_carrier: dict[str, int] = {}

    for item in candidates:
        segs = item.get("flights") or []
        if len(segs) != 1:
            # Strict direct non-stop guard
            continue
        raw_price = item.get("price")
        if not isinstance(raw_price, (int, float)):
            continue
        price = round10(float(raw_price))
        if not (MIN_VALID_PRICE <= price <= MAX_VALID_PRICE):
            continue
        carrier = extract_carrier_code(segs[0].get("flight_number", ""))
        if not carrier:
            continue
        if carrier not in best_by_carrier or price < best_by_carrier[carrier]:
            best_by_carrier[carrier] = price

    updated = 0
    for f in data.get("flights", []):
        if f["origin"] == origin and f["destination"] == dest and f["airlineCode"] in best_by_carrier:
            if reprice_flight(f, best_by_carrier[f["airlineCode"]], verified_date):
                updated += 1
    return updated


def _parse_int(raw: str, default: int | None = None) -> int | None:
    s = re.sub(r"[^\d\-]", "", str(raw or ""))
    if not s or s == "-":
        return default
    try:
        return int(s)
    except ValueError:
        return default


def _parse_float(raw: str, default: float | None = None) -> float | None:
    s = str(raw or "").strip()
    if not s:
        return default
    try:
        return float(s)
    except ValueError:
        return default


def sync_deals_from_csv(data: dict, csv_text: str, verified_date: str) -> int:
    """Upsert deals from a published Google Sheets CSV; invalid rows are skipped safely."""
    reader = csv.DictReader(io.StringIO(csv_text.lstrip("\ufeff")))
    deals = data.setdefault("deals", [])
    by_id = {d["id"]: idx for idx, d in enumerate(deals) if "id" in d}
    synced = 0

    for row in reader:
        did = str(row.get("id") or "").strip()
        title = str(row.get("title") or "").strip()
        provider = str(row.get("provider") or "").strip()
        provider_id = str(row.get("providerId") or "").strip()
        region = str(row.get("region") or "").strip()
        route = str(row.get("route") or "").strip()
        price = _parse_int(row.get("price", ""))
        orig_price = _parse_int(row.get("originalPrice", ""))
        source_url = str(row.get("sourceUrl") or "").strip()
        if not (
            did and title and provider and provider_id and region and route
            and price is not None and orig_price is not None
            and orig_price >= price > 0
            and is_valid_https_url(source_url)
        ):
            continue

        highlights_raw = str(row.get("highlights") or "")
        highlights = [h.strip() for h in highlights_raw.split("|") if h.strip()] or ["官方即時促銷專案"]
        record = {
            "id": did,
            "title": title,
            "provider": provider,
            "providerId": provider_id,
            "region": region,
            "route": route,
            "price": price,
            "originalPrice": orig_price,
            "travelPeriod": str(row.get("travelPeriod") or "即日起 - 2027/06").strip(),
            "validUntil": str(row.get("validUntil") or "2027-06-30").strip(),
            "highlights": highlights,
            "sourceUrl": source_url,
            "retrievedAt": str(row.get("retrievedAt") or verified_date).strip() or verified_date,
        }
        if did in by_id:
            deals[by_id[did]] = record
        else:
            by_id[did] = len(deals)
            deals.append(record)
        synced += 1

    return synced


def sync_promos_from_csv(data: dict, csv_text: str) -> int:
    """Upsert promo/credit-card rules from a published Google Sheets CSV."""
    reader = csv.DictReader(io.StringIO(csv_text.lstrip("\ufeff")))
    promos = data.setdefault("promos", [])
    by_id = {p["id"]: idx for idx, p in enumerate(promos) if "id" in p}
    synced = 0

    for row in reader:
        pid = str(row.get("id") or "").strip()
        name = str(row.get("name") or "").strip()
        category = str(row.get("category") or "promo_code").strip()
        dtype = str(row.get("discountType") or "").strip()
        dval = _parse_float(row.get("discountValue", ""))
        min_spend = _parse_int(row.get("minSpend", "0"), 0)
        max_disc = _parse_int(row.get("maxDiscount", "0"), 0)
        source_url = str(row.get("sourceUrl") or "").strip()

        if not (
            pid and name and dtype in ("fixed", "percent")
            and dval is not None and dval > 0
            and min_spend is not None and max_disc is not None
            and is_valid_https_url(source_url)
        ):
            continue

        providers_raw = str(row.get("applicableProviders") or "all").strip()
        providers = [p.strip() for p in providers_raw.split("|") if p.strip()] or ["all"]
        clean_dval: int | float = int(dval) if dval == int(dval) else dval
        record = {
            "id": pid,
            "name": name,
            "category": category or "promo_code",
            "applicableProviders": providers,
            "discountType": dtype,
            "discountValue": clean_dval,
            "minSpend": min_spend,
            "maxDiscount": max_disc,
            "code": str(row.get("code") or "").strip(),
            "description": str(row.get("description") or name).strip(),
            "sourceUrl": source_url,
        }
        if pid in by_id:
            promos[by_id[pid]] = record
        else:
            by_id[pid] = len(promos)
            promos.append(record)
        synced += 1

    return synced


def reconcile_date_prices(data: dict) -> None:
    """Keep every route's anchor departDate minPrice strictly equal to min(basePrice)."""
    flights = data.get("flights", [])
    if not flights:
        return
    anchor_date = data.get("meta", {}).get("defaultDepartDate") or flights[0].get("departDate")

    route_min: dict[str, int] = {}
    for f in flights:
        rk = f"{f['origin']}-{f['destination']}"
        bp = int(f["basePrice"])
        if rk not in route_min or bp < route_min[rk]:
            route_min[rk] = bp

    date_prices = data.get("datePrices", {})
    for rk, min_p in route_min.items():
        entries = date_prices.get(rk)
        if not isinstance(entries, list):
            continue
        anchor_entry = next((e for e in entries if e.get("date") == anchor_date), None)
        if anchor_entry is not None:
            anchor_entry["minPrice"] = min_p


def select_serpapi_routes(
    data: dict,
    cursor: int,
    max_routes: int,
) -> tuple[list[tuple[str, str]], int]:
    """Select next batch of unique (origin, destination) routes in round-robin order."""
    if max_routes <= 0:
        return [], cursor
    routes = sorted({(f["origin"], f["destination"]) for f in data.get("flights", [])})
    if not routes:
        return [], 0
    total = len(routes)
    start = cursor % total
    batch = [routes[(start + i) % total] for i in range(min(max_routes, total))]
    next_cursor = (start + len(batch)) % total
    return batch, next_cursor


def run_update(
    data_path: Path,
    state_path: Path,
    max_serpapi_routes: int = 6,
    roll_threshold_days: int = 14,
    force_roll_dates: bool = False,
    dry_run: bool = False,
    skip_network: bool = False,
) -> dict:
    data = json.loads(data_path.read_text(encoding="utf-8"))
    state_obj = (
        json.loads(state_path.read_text(encoding="utf-8"))
        if state_path.exists()
        else {"serpapi_cursor": 0, "runs": 0}
    )

    today = taipei_today()
    verified_str = today.isoformat()
    dates_rolled = maybe_roll_dates(data, today, threshold_days=roll_threshold_days, force=force_roll_dates)

    tp_updated = 0
    serp_updated = 0
    deals_synced = 0
    promos_synced = 0
    active_sources: list[str] = []

    if not skip_network:
        tp_token = os.environ.get("TRAVELPAYOUTS_TOKEN", "").strip()
        if tp_token:
            try:
                anchor = data.get("meta", {}).get("defaultDepartDate") or data["flights"][0]["departDate"]
                dep_month = anchor[:7]
                records = fetch_travelpayouts_direct(tp_token, ORIGINS, dep_month)
                tp_updated = apply_travelpayouts_updates(data, records, verified_str)
                active_sources.append(f"Travelpayouts v3 ({tp_updated})")
            except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
                print(f"[WARN] Travelpayouts API error: {exc}", file=sys.stderr)

        serp_key = os.environ.get("SERPAPI_API_KEY", "").strip()
        if serp_key and max_serpapi_routes > 0:
            batch, next_cursor = select_serpapi_routes(
                data, int(state_obj.get("serpapi_cursor", 0)), max_serpapi_routes
            )
            anchor_dep = data.get("meta", {}).get("defaultDepartDate") or data["flights"][0]["departDate"]
            anchor_ret = data.get("meta", {}).get("defaultReturnDate") or data["flights"][0]["returnDate"]
            for orig, dest in batch:
                try:
                    payload = fetch_serpapi_route(serp_key, orig, dest, anchor_dep, anchor_ret)
                    serp_updated += apply_serpapi_updates(data, orig, dest, payload, verified_str)
                except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
                    print(f"[WARN] SerpApi error on {orig}-{dest}: {exc}", file=sys.stderr)
            state_obj["serpapi_cursor"] = next_cursor
            active_sources.append(f"SerpApi Google Flights ({serp_updated})")

        deals_csv_url = os.environ.get("DEALS_SHEET_CSV_URL", "").strip()
        if deals_csv_url:
            try:
                csv_text = http_get_text(deals_csv_url)
                deals_synced = sync_deals_from_csv(data, csv_text, verified_str)
                active_sources.append(f"Google Sheets Deals ({deals_synced})")
            except (urllib.error.URLError, TimeoutError) as exc:
                print(f"[WARN] Deals CSV fetch error: {exc}", file=sys.stderr)

        promos_csv_url = os.environ.get("PROMOS_SHEET_CSV_URL", "").strip()
        if promos_csv_url:
            try:
                csv_text = http_get_text(promos_csv_url)
                promos_synced = sync_promos_from_csv(data, csv_text)
                active_sources.append(f"Google Sheets Promos ({promos_synced})")
            except (urllib.error.URLError, TimeoutError) as exc:
                print(f"[WARN] Promos CSV fetch error: {exc}", file=sys.stderr)

    reconcile_date_prices(data)

    changed_data = bool(dates_rolled or tp_updated or serp_updated or deals_synced or promos_synced)
    meta = data.setdefault("meta", {})
    if changed_data:
        meta["retrievedAt"] = verified_str
    meta["lastCheckedAt"] = taipei_now_iso()
    meta["autoUpdateSource"] = (
        " / ".join(active_sources)
        if active_sources
        else "已就緒（尚未設定 API Secret，保留查核基準資料）"
    )

    state_obj["last_run_at"] = meta["lastCheckedAt"]
    state_obj["runs"] = int(state_obj.get("runs", 0)) + 1

    if not dry_run and (changed_data or active_sources):
        data_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        state_path.write_text(json.dumps(state_obj, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    summary = {
        "dates_rolled": dates_rolled,
        "tp_updated": tp_updated,
        "serp_updated": serp_updated,
        "deals_synced": deals_synced,
        "promos_synced": promos_synced,
        "changed_data": changed_data,
        "auto_update_source": meta["autoUpdateSource"],
        "dry_run": dry_run,
    }
    print(f"Updater complete: {summary}")
    return summary


def main():
    root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(description="Auto-update flight fares and Taiwan travel deals.")
    parser.add_argument("--data", type=Path, default=root / "data" / "flights_data.json")
    parser.add_argument("--state", type=Path, default=root / "data" / "update_state.json")
    parser.add_argument("--max-serpapi-routes", type=int, default=6)
    parser.add_argument("--roll-threshold-days", type=int, default=14)
    parser.add_argument("--force-roll-dates", action="store_true")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--skip-network", action="store_true")
    args = parser.parse_args()

    run_update(
        data_path=args.data,
        state_path=args.state,
        max_serpapi_routes=args.max_serpapi_routes,
        roll_threshold_days=args.roll_threshold_days,
        force_roll_dates=args.force_roll_dates,
        dry_run=args.dry_run,
        skip_network=args.skip_network,
    )


if __name__ == "__main__":
    main()
