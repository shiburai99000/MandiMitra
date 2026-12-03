import os
from datetime import datetime, timedelta
import numpy as np
import pandas as pd

from config import CSV_DATA_PATH
from database import get_connection, init_db, import_prices_from_csv

CROPS = [
    ("Wheat", "Cereal", "₹ per quintal", "Low", 4.0),
    ("Rice", "Cereal", "₹ per quintal", "Low", 5.0),
    ("Tomato", "Vegetable", "₹ per quintal", "High", 45.0),
    ("Potato", "Vegetable", "₹ per quintal", "Medium", 12.0),
    ("Onion", "Vegetable", "₹ per quintal", "Medium", 15.0),
    ("Apple", "Fruit", "₹ per quintal", "Medium-High", 40.0),
    ("Maize", "Cereal", "₹ per quintal", "Low", 4.0),
]

MANDIS = [
    ("Azadpur Mandi", "Delhi", "Delhi", 45.0, 110.0, 22.0),
    ("Lasalgaon Mandi", "Nashik", "Maharashtra", 185.0, 280.0, 16.0),
    ("Khanna Mandi", "Ludhiana", "Punjab", 120.0, 195.0, 15.0),
    ("Vashi APMC", "Navi Mumbai", "Maharashtra", 210.0, 310.0, 25.0),
    ("Dewas Mandi", "Dewas", "Madhya Pradesh", 80.0, 145.0, 14.0),
]

# Base modal price and mandi price offsets (designed so distant mandis sometimes
# have higher nominal prices, but nearby mandis can win on net return).
CROP_BASE_PARAMS = {
    "Wheat": {"base": 2360, "spread": 95, "mandi_offsets": [65, -20, 35, 95, 25]},
    "Rice": {"base": 3220, "spread": 130, "mandi_offsets": [80, 15, 55, 120, -10]},
    "Tomato": {"base": 2550, "spread": 180, "mandi_offsets": [90, 40, -30, 130, 10]},
    "Potato": {"base": 1540, "spread": 90, "mandi_offsets": [75, -15, 30, 105, 5]},
    "Onion": {"base": 2380, "spread": 160, "mandi_offsets": [85, 50, -25, 110, 0]},
    "Apple": {"base": 7650, "spread": 320, "mandi_offsets": [180, -90, 120, 240, -60]},
    "Maize": {"base": 2120, "spread": 85, "mandi_offsets": [55, 10, 25, 85, 20]},
}


def generate_synthetic_csv(csv_path: str, days: int = 45, end_date_str: str = "2026-12-03"):
    """Generate deterministic synthetic mandi price history CSV."""
    rng = np.random.default_rng(42)
    end_date = datetime.strptime(end_date_str, "%Y-%m-%d")
    dates = [(end_date - timedelta(days=days - 1 - i)).strftime("%Y-%m-%d") for i in range(days)]

    rows = []
    for crop_name, *_ in CROPS:
        params = CROP_BASE_PARAMS[crop_name]
        base = params["base"]
        spread = params["spread"]
        mandi_offsets = params["mandi_offsets"]

        for m_idx, (mandi_name, *_) in enumerate(MANDIS):
            offset = mandi_offsets[m_idx]
            for d_idx, date_str in enumerate(dates):
                t = d_idx / max(days - 1, 1)

                if crop_name == "Tomato":
                    # Scenario A: Recent declining trend (rose slightly early, then fell sharply)
                    if d_idx < 20:
                        trend = 280 * (d_idx / 20.0)
                    else:
                        trend = 280 - 1120 * ((d_idx - 20) / float(days - 21))
                    noise = rng.normal(0, 35)
                elif crop_name == "Wheat":
                    # Scenario B: Steady/improving price trend with low volatility
                    trend = 520 * t + 6 * np.sin(d_idx * 0.25)
                    noise = rng.normal(0, 8)
                elif crop_name == "Onion":
                    # Volatile/mixed trend to demonstrate UNCERTAIN or cautious signals
                    trend = 140 * np.sin(d_idx * 0.45) + 40 * np.cos(d_idx * 0.2)
                    noise = rng.normal(0, 95)
                elif crop_name == "Rice":
                    trend = 110 * t + 25 * np.sin(d_idx * 0.2)
                    noise = rng.normal(0, 22)
                elif crop_name == "Potato":
                    trend = -70 * t + 55 * np.sin(d_idx * 0.3)
                    noise = rng.normal(0, 28)
                elif crop_name == "Apple":
                    trend = 350 * t + 80 * np.sin(d_idx * 0.22)
                    noise = rng.normal(0, 65)
                else:  # Maize
                    trend = 95 * t + 20 * np.cos(d_idx * 0.28)
                    noise = rng.normal(0, 20)

                modal = round(max(400.0, base + offset + trend + noise), 2)
                half_spread = max(30.0, spread * (0.85 + 0.3 * rng.random()) / 2.0)
                min_p = round(max(250.0, modal - half_spread), 2)
                max_p = round(modal + half_spread, 2)

                rows.append(
                    {
                        "crop_name": crop_name,
                        "mandi_name": mandi_name,
                        "date": date_str,
                        "min_price": min_p,
                        "max_price": max_p,
                        "modal_price": modal,
                        "unit": "₹ per quintal",
                        "is_synthetic": 1,
                    }
                )

    os.makedirs(os.path.dirname(csv_path), exist_ok=True)
    pd.DataFrame(rows).to_csv(csv_path, index=False)
    return len(rows)


def seed_database():
    """Initialize SQLite schema, seed crops & mandis, generate CSV, and import it."""
    init_db()
    conn = get_connection()
    cursor = conn.cursor()

    for name, category, unit, perishability, storage_cost in CROPS:
        cursor.execute(
            """
            INSERT INTO crops (name, category, unit, perishability, default_storage_cost_per_day)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(name) DO UPDATE SET
                category = excluded.category,
                unit = excluded.unit,
                perishability = excluded.perishability,
                default_storage_cost_per_day = excluded.default_storage_cost_per_day
            """,
            (name, category, unit, perishability, storage_cost),
        )

    for name, location, state, distance_km, transport_cost, storage_cost in MANDIS:
        cursor.execute(
            """
            INSERT INTO mandis (name, location, state, distance_km, transport_cost_per_quintal, storage_cost_per_quintal_day)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(name) DO UPDATE SET
                location = excluded.location,
                state = excluded.state,
                distance_km = excluded.distance_km,
                transport_cost_per_quintal = excluded.transport_cost_per_quintal,
                storage_cost_per_quintal_day = excluded.storage_cost_per_quintal_day
            """,
            (name, location, state, distance_km, transport_cost, storage_cost),
        )

    conn.commit()
    conn.close()

    total_rows = generate_synthetic_csv(CSV_DATA_PATH)
    imported = import_prices_from_csv(CSV_DATA_PATH)
    print(f"Generated {total_rows} synthetic rows at {CSV_DATA_PATH} and imported {imported} records into SQLite.")


if __name__ == "__main__":
    seed_database()
