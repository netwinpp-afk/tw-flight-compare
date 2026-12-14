#!/usr/bin/env python3
"""Zero-dependency CI data validator for 旅伴機票手帳 (data/flights_data.json)."""

import argparse
import json
import sys
from pathlib import Path
from urllib.parse import urlparse

EXPECTED_ORIGINS = {"TPE", "TSA", "RMQ", "KHH"}
EXPECTED_REGIONS = {"日本", "韓國", "港澳中國", "東南亞", "北美", "歐洲", "紐澳中東"}
BANNED_FLIGHT_NUMBERS = {"BR67", "BR75", "BR61", "CX469/CX705", "CI124"}
BANNED_AIRPORTS = {"AKJ"}


def is_valid_https_url(url) -> bool:
    if not isinstance(url, str):
        return False
    u = url.strip()
    if not u.startswith("https://") or "example.com" in u:
        return False
    parsed = urlparse(u)
    return bool(parsed.scheme == "https" and parsed.netloc and "." in parsed.netloc)


def validate_dataset(data: dict) -> list[str]:
    errors: list[str] = []

    def check(cond: bool, msg: str):
        if not cond:
            errors.append(msg)

    meta = data.get("meta", {})
    airports_list = data.get("airports", [])
    flights = data.get("flights", [])
    date_prices = data.get("datePrices", {})
    deals = data.get("deals", [])
    promos = data.get("promos", [])

    check(isinstance(meta, dict), "meta must be an object")
    check(meta.get("directOnly") is True, "meta.directOnly must be True")
    check(bool(airports_list), "airports must be non-empty")
    check(bool(flights), "flights must be non-empty")

    airports = {a.get("code"): a for a in airports_list if isinstance(a, dict)}
    for code in EXPECTED_ORIGINS:
        check(code in airports and airports[code].get("isOrigin") is True, f"Missing Taiwan origin airport: {code}")

    for banned_ap in BANNED_AIRPORTS:
        check(banned_ap not in airports, f"Suspended/banned airport present: {banned_ap}")

    dest_regions = {a.get("region") for a in airports.values() if not a.get("isOrigin")}
    check(dest_regions == EXPECTED_REGIONS, f"Destination regions mismatch: {sorted(map(str, dest_regions))}")

    flight_ids = set()
    origin_counts = {o: 0 for o in EXPECTED_ORIGINS}
    route_pairs = set()
    route_min_base: dict[str, int] = {}

    anchor_depart = meta.get("defaultDepartDate") or (flights[0].get("departDate") if flights else "2027-01-15")

    for f in flights:
        fid = f.get("id", "<missing-id>")
        check(bool(fid) and fid not in flight_ids, f"Duplicate or missing flight id: {fid}")
        flight_ids.add(fid)

        check(f.get("stops") == 0, f"{fid}: stops must be 0")
        check(f.get("stopInfo") == "直飛", f"{fid}: stopInfo must be 直飛")
        orig = f.get("origin")
        dest = f.get("destination")
        check(orig in EXPECTED_ORIGINS, f"{fid}: invalid origin {orig}")
        check(dest in airports and not airports[dest].get("isOrigin"), f"{fid}: invalid destination {dest}")
        fno = f.get("flightNumber")
        check(bool(fno), f"{fid}: missing flightNumber")
        check(fno not in BANNED_FLIGHT_NUMBERS, f"{fid}: banned 1-stop/canceled flightNumber {fno}")

        if orig in origin_counts:
            origin_counts[orig] += 1

        dur = f.get("durationMinutes", 0)
        check(isinstance(dur, int) and 50 <= dur <= 1050, f"{fid}: implausible durationMinutes {dur}")

        base = f.get("basePrice", 0)
        check(isinstance(base, int) and 3000 <= base <= 80000, f"{fid}: basePrice {base} out of bounds [3000, 80000]")

        offers = f.get("offers", [])
        check(isinstance(offers, list) and len(offers) >= 3, f"{fid}: expected >= 3 offers")
        if offers:
            min_offer = min(o.get("price", 0) for o in offers)
            check(base == min_offer, f"{fid}: basePrice ({base}) != min(offers.price) ({min_offer})")

        if f.get("type") == "lcc":
            check(f.get("checkedBaggageIncluded") is False, f"{fid}: LCC checkedBaggageIncluded must be False")
            check(f.get("checkedBaggageKg") == 0, f"{fid}: LCC checkedBaggageKg must be 0")
            check(isinstance(f.get("baggageAddonPrice"), int) and f["baggageAddonPrice"] > 0, f"{fid}: invalid LCC baggageAddonPrice")
        else:
            check(f.get("checkedBaggageIncluded") is True, f"{fid}: traditional checkedBaggageIncluded must be True")
            check(isinstance(f.get("checkedBaggageKg"), int) and f["checkedBaggageKg"] >= 23, f"{fid}: traditional baggage < 23kg")
            check(f.get("baggageAddonPrice") == 0, f"{fid}: traditional baggageAddonPrice must be 0")

        ph = f.get("priceHistory", [])
        check(
            isinstance(ph, list) and len(ph) == 7 and all(isinstance(x, int) and x > 0 for x in ph),
            f"{fid}: invalid 7-point priceHistory",
        )

        for idx, o in enumerate(offers):
            check(o.get("baggageAddon") == f.get("baggageAddonPrice"), f"{fid} offer[{idx}] baggageAddon mismatch")
            check(isinstance(o.get("price"), int) and 3000 <= o["price"] <= 80000, f"{fid} offer[{idx}] price out of bounds")
            check(is_valid_https_url(o.get("deepLink")), f"{fid} offer[{idx}] invalid deepLink")
            check(is_valid_https_url(o.get("sourceUrl")), f"{fid} offer[{idx}] invalid sourceUrl")

        rk = f"{orig}-{dest}"
        route_pairs.add(rk)
        if rk not in route_min_base or base < route_min_base[rk]:
            route_min_base[rk] = base

    for o in EXPECTED_ORIGINS:
        check(origin_counts[o] >= 5, f"Origin {o} has too few direct flights: {origin_counts[o]}")

    check(set(date_prices.keys()) == route_pairs, f"datePrices keys mismatch: {len(date_prices)} vs {len(route_pairs)}")
    for rk, entries in date_prices.items():
        check(isinstance(entries, list) and len(entries) == 7, f"datePrices[{rk}] expected 7 entries")
        if isinstance(entries, list):
            anchor_entry = next((e for e in entries if e.get("date") == anchor_depart), None)
            check(
                anchor_entry is not None and anchor_entry.get("minPrice") == route_min_base.get(rk),
                f"datePrices[{rk}] anchor {anchor_depart} mismatch",
            )

    for d in deals:
        did = d.get("id", "<deal>")
        check(isinstance(d.get("price"), int) and isinstance(d.get("originalPrice"), int) and d["originalPrice"] >= d["price"] > 0, f"{did}: invalid price/originalPrice")
        check(is_valid_https_url(d.get("sourceUrl")), f"{did}: invalid sourceUrl")

    for p in promos:
        pid = p.get("id", "<promo>")
        check(p.get("discountType") in ("fixed", "percent"), f"{pid}: invalid discountType")
        check(is_valid_https_url(p.get("sourceUrl")), f"{pid}: invalid sourceUrl")

    return errors


def main():
    default_data = Path(__file__).resolve().parent.parent / "data" / "flights_data.json"
    parser = argparse.ArgumentParser(description="Validate flights_data.json invariants.")
    parser.add_argument("--data", type=Path, default=default_data, help="Path to flights_data.json")
    args = parser.parse_args()

    data = json.loads(args.data.read_text(encoding="utf-8"))
    errors = validate_dataset(data)
    if errors:
        print(f"VALIDATION FAILED ({len(errors)} errors):", file=sys.stderr)
        for err in errors[:50]:
            print(f"  - {err}", file=sys.stderr)
        sys.exit(1)

    print(
        f"VALIDATION PASSED: {len(data['airports'])} airports, "
        f"{len(data['flights'])} direct flights, "
        f"{len(data['datePrices'])} routes, "
        f"{len(data['deals'])} deals, {len(data['promos'])} promos."
    )


if __name__ == "__main__":
    main()
