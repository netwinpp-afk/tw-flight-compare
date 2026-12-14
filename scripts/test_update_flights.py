#!/usr/bin/env python3
"""Unit tests for scripts/update_flights.py + scripts/validate_data.py."""

import copy
import json
import sys
import unittest
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import update_flights as uf
import validate_data as vd


class UpdateFlightsTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.base_data = json.loads((ROOT / "data" / "flights_data.json").read_text(encoding="utf-8"))

    def fresh_data(self):
        return copy.deepcopy(self.base_data)

    def test_travelpayouts_direct_only_and_spread_preservation(self):
        data = self.fresh_data()
        target = next(f for f in data["flights"] if f["origin"] == "TPE" and f["destination"] == "ISG" and f["airlineCode"] == "IT")
        old_base = target["basePrice"]
        old_spreads = [o["price"] - old_base for o in target["offers"]]

        records = [
            # 1-stop flight should be ignored even if ultra cheap
            {
                "origin": "TPE",
                "destination": "ISG",
                "origin_airport": "TPE",
                "destination_airport": "ISG",
                "airline": "IT",
                "price": 3200,
                "transfers": 1,
                "return_transfers": 0,
                "departure_at": "2027-01-15T06:35:00+08:00",
            },
            # Valid nonstop update
            {
                "origin": "TPE",
                "destination": "ISG",
                "origin_airport": "TPE",
                "destination_airport": "ISG",
                "airline": "IT",
                "price": 6244,  # rounds to 6240
                "transfers": 0,
                "return_transfers": 0,
                "departure_at": "2027-01-15T06:35:00+08:00",
            },
        ]
        cnt = uf.apply_travelpayouts_updates(data, records, "2026-12-08")
        self.assertEqual(cnt, 1)
        self.assertEqual(target["basePrice"], 6240)
        self.assertEqual(target["priceHistory"][-1], 6240)
        self.assertEqual(len(target["priceHistory"]), 7)
        new_spreads = [o["price"] - 6240 for o in target["offers"]]
        self.assertEqual(new_spreads, old_spreads)
        self.assertTrue(all(o["verifiedDate"] == "2026-12-08" for o in target["offers"]))

        uf.reconcile_date_prices(data)
        self.assertEqual(vd.validate_dataset(data), [])

    def test_serpapi_strict_nonstop_and_carrier_parsing(self):
        data = self.fresh_data()
        target = next(f for f in data["flights"] if f["origin"] == "TPE" and f["destination"] == "TOY" and f["airlineCode"] == "CI")
        starflyer = next(f for f in data["flights"] if f["origin"] == "TPE" and f["destination"] == "KKJ" and f["airlineCode"] == "7G")

        payload_toy = {
            "best_flights": [
                {
                    # 2 segments -> MUST BE REJECTED!
                    "flights": [
                        {"flight_number": "CI 100"},
                        {"flight_number": "NH 315"},
                    ],
                    "price": 9900,
                },
                {
                    # 1 nonstop segment -> accepted
                    "flights": [{"flight_number": "CI 170"}],
                    "price": 14920,
                },
            ]
        }
        updated_toy = uf.apply_serpapi_updates(data, "TPE", "TOY", payload_toy, "2026-12-08")
        self.assertEqual(updated_toy, 1)
        self.assertEqual(target["basePrice"], 14920)

        payload_kkj = {
            "other_flights": [
                {"flights": [{"flight_number": "7G 800"}], "price": 10350},
            ]
        }
        updated_kkj = uf.apply_serpapi_updates(data, "TPE", "KKJ", payload_kkj, "2026-12-08")
        self.assertEqual(updated_kkj, 1)
        self.assertEqual(starflyer["basePrice"], 10350)

        uf.reconcile_date_prices(data)
        self.assertEqual(vd.validate_dataset(data), [])

    def test_google_sheets_csv_upsert_and_validation(self):
        data = self.fresh_data()
        deals_csv = (ROOT / "data" / "templates" / "deals_template.csv").read_text(encoding="utf-8")
        # Append a malformed row (invalid http URL + price > originalPrice) that must be ignored
        bad_row = "deal-bad,Invalid,ez,eztravel,日本,TPE-NRT,9999,5000,2027/01,2027-06-30,bad,http://bad.com,2026-12-08\n"
        synced_deals = uf.sync_deals_from_csv(data, deals_csv + bad_row, "2026-12-08")
        self.assertEqual(synced_deals, 2)
        self.assertEqual(len(data["deals"]), 22)
        self.assertFalse(any(d["id"] == "deal-bad" for d in data["deals"]))

        promos_csv = (ROOT / "data" / "templates" / "promos_template.csv").read_text(encoding="utf-8")
        synced_promos = uf.sync_promos_from_csv(data, promos_csv)
        self.assertEqual(synced_promos, 2)
        self.assertEqual(len(data["promos"]), 14)

        self.assertEqual(vd.validate_dataset(data), [])

    def test_maybe_roll_dates_preserves_anchor_invariants(self):
        data = self.fresh_data()
        today = date(2027, 1, 5)  # 10 days before 2027-01-15 (< 14 threshold)
        rolled = uf.maybe_roll_dates(data, today, threshold_days=14)
        self.assertTrue(rolled)
        self.assertEqual(data["meta"]["defaultDepartDate"], "2027-02-04")
        self.assertEqual(data["meta"]["defaultReturnDate"], "2027-02-09")
        # Check every route datePrices center matches defaultDepartDate and validator passes
        uf.reconcile_date_prices(data)
        for entries in data["datePrices"].values():
            self.assertEqual(entries[3]["date"], "2027-02-04")
        self.assertEqual(vd.validate_dataset(data), [])

    def test_round_robin_cursor(self):
        data = self.fresh_data()
        b1, c1 = uf.select_serpapi_routes(data, 0, 6)
        b2, c2 = uf.select_serpapi_routes(data, c1, 6)
        self.assertEqual(len(b1), 6)
        self.assertEqual(len(b2), 6)
        self.assertEqual(set(b1).intersection(set(b2)), set())
        self.assertEqual(c2, 12)


if __name__ == "__main__":
    unittest.main(verbosity=2)
