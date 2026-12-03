import os
import sqlite3
import pandas as pd
from config import DB_PATH


def get_connection():
    """Return a SQLite connection with row_factory enabled."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db():
    """Create database tables if they do not exist."""
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS crops (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            category TEXT NOT NULL,
            unit TEXT NOT NULL DEFAULT '₹ per quintal',
            perishability TEXT NOT NULL,
            default_storage_cost_per_day REAL NOT NULL
        );
        """
    )

    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS mandis (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            location TEXT NOT NULL,
            state TEXT NOT NULL,
            distance_km REAL NOT NULL,
            transport_cost_per_quintal REAL NOT NULL,
            storage_cost_per_quintal_day REAL NOT NULL
        );
        """
    )

    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS prices (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            crop_id INTEGER NOT NULL,
            mandi_id INTEGER NOT NULL,
            date TEXT NOT NULL,
            min_price REAL NOT NULL,
            max_price REAL NOT NULL,
            modal_price REAL NOT NULL,
            unit TEXT NOT NULL DEFAULT '₹ per quintal',
            is_synthetic INTEGER NOT NULL DEFAULT 1,
            FOREIGN KEY (crop_id) REFERENCES crops(id) ON DELETE CASCADE,
            FOREIGN KEY (mandi_id) REFERENCES mandis(id) ON DELETE CASCADE,
            UNIQUE(crop_id, mandi_id, date)
        );
        """
    )

    cursor.execute("CREATE INDEX IF NOT EXISTS idx_prices_date ON prices(date);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_prices_crop_mandi ON prices(crop_id, mandi_id);")

    conn.commit()
    conn.close()


def import_prices_from_csv(csv_path: str) -> int:
    """
    Import price records from a CSV file into SQLite.
    Expected columns:
      crop_name, mandi_name, date, min_price, max_price, modal_price, unit, is_synthetic
    Returns number of inserted/updated rows.
    """
    if not os.path.exists(csv_path):
        raise FileNotFoundError(f"CSV file not found: {csv_path}")

    df = pd.read_csv(csv_path)
    required_cols = {
        "crop_name",
        "mandi_name",
        "date",
        "min_price",
        "max_price",
        "modal_price",
    }
    missing = required_cols - set(df.columns)
    if missing:
        raise ValueError(f"CSV is missing required columns: {sorted(missing)}")

    conn = get_connection()
    cursor = conn.cursor()

    crops_map = {
        row["name"]: row["id"]
        for row in cursor.execute("SELECT id, name FROM crops").fetchall()
    }
    mandis_map = {
        row["name"]: row["id"]
        for row in cursor.execute("SELECT id, name FROM mandis").fetchall()
    }

    inserted = 0
    for _, row in df.iterrows():
        crop_id = crops_map.get(str(row["crop_name"]).strip())
        mandi_id = mandis_map.get(str(row["mandi_name"]).strip())
        if crop_id is None or mandi_id is None:
            continue

        unit = str(row.get("unit", "₹ per quintal"))
        is_synthetic = int(row.get("is_synthetic", 1))

        cursor.execute(
            """
            INSERT INTO prices (crop_id, mandi_id, date, min_price, max_price, modal_price, unit, is_synthetic)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(crop_id, mandi_id, date) DO UPDATE SET
                min_price = excluded.min_price,
                max_price = excluded.max_price,
                modal_price = excluded.modal_price,
                unit = excluded.unit,
                is_synthetic = excluded.is_synthetic
            """,
            (
                crop_id,
                mandi_id,
                str(row["date"]).strip(),
                float(row["min_price"]),
                float(row["max_price"]),
                float(row["modal_price"]),
                unit,
                is_synthetic,
            ),
        )
        inserted += 1

    conn.commit()
    conn.close()
    return inserted
