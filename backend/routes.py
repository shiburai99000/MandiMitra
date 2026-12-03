from flask import Blueprint, jsonify, request
import pandas as pd

from database import get_connection
from analytics import compute_price_history_metrics, generate_selling_recommendation
from chatbot import chat_with_gemini
from config import GEMINI_API_KEY, GEMINI_MODEL

api_bp = Blueprint("api", __name__, url_prefix="/api")


def _get_latest_date(conn) -> str | None:
    row = conn.execute("SELECT MAX(date) AS max_date FROM prices").fetchone()
    return row["max_date"] if row and row["max_date"] else None


@api_bp.route("/health", methods=["GET"])
def health_check():
    conn = get_connection()
    latest_date = _get_latest_date(conn)
    count = conn.execute("SELECT COUNT(*) AS cnt FROM prices").fetchone()["cnt"]
    conn.close()
    return jsonify(
        {
            "status": "ok",
            "service": "MandiMitra API",
            "latest_date": latest_date,
            "price_records": count,
            "is_demo_data": True,
        }
    )


@api_bp.route("/crops", methods=["GET"])
def get_crops():
    conn = get_connection()
    rows = conn.execute(
        "SELECT id, name, category, unit, perishability, default_storage_cost_per_day FROM crops ORDER BY name"
    ).fetchall()
    conn.close()
    return jsonify({"crops": [dict(r) for r in rows]})


@api_bp.route("/mandis", methods=["GET"])
def get_mandis():
    conn = get_connection()
    rows = conn.execute(
        """
        SELECT id, name, location, state, distance_km,
               transport_cost_per_quintal, storage_cost_per_quintal_day
        FROM mandis
        ORDER BY distance_km ASC
        """
    ).fetchall()
    conn.close()
    return jsonify({"mandis": [dict(r) for r in rows]})


@api_bp.route("/prices", methods=["GET"])
def get_prices():
    crop = request.args.get("crop", "").strip()
    mandi = request.args.get("mandi", "").strip()
    date = request.args.get("date", "").strip()
    search = request.args.get("search", "").strip().lower()
    sort_by = request.args.get("sort_by", "date").strip()
    sort_order = request.args.get("sort_order", "desc").strip().lower()
    limit = min(int(request.args.get("limit", 200)), 500)

    allowed_sort = {
        "date": "p.date",
        "modal_price": "p.modal_price",
        "min_price": "p.min_price",
        "max_price": "p.max_price",
        "crop": "c.name",
        "mandi": "m.name",
    }
    sort_col = allowed_sort.get(sort_by, "p.date")
    order_sql = "ASC" if sort_order == "asc" else "DESC"

    query = """
        SELECT p.id, c.name AS crop_name, c.category, m.name AS mandi_name,
               m.location, m.state, p.min_price, p.max_price, p.modal_price,
               p.date, p.unit, p.is_synthetic
        FROM prices p
        JOIN crops c ON p.crop_id = c.id
        JOIN mandis m ON p.mandi_id = m.id
        WHERE 1=1
    """
    params = []

    if crop and crop.lower() != "all":
        query += " AND LOWER(c.name) = LOWER(?)"
        params.append(crop)
    if mandi and mandi.lower() != "all":
        query += " AND LOWER(m.name) = LOWER(?)"
        params.append(mandi)
    if date:
        query += " AND p.date = ?"
        params.append(date)
    if search:
        query += " AND (LOWER(c.name) LIKE ? OR LOWER(m.name) LIKE ? OR LOWER(m.location) LIKE ?)"
        like_term = f"%{search}%"
        params.extend([like_term, like_term, like_term])

    query += f" ORDER BY {sort_col} {order_sql}, c.name ASC LIMIT ?"
    params.append(limit)

    conn = get_connection()
    rows = conn.execute(query, params).fetchall()
    latest_date = _get_latest_date(conn)
    dates_rows = conn.execute("SELECT DISTINCT date FROM prices ORDER BY date DESC").fetchall()
    conn.close()

    return jsonify(
        {
            "prices": [dict(r) for r in rows],
            "count": len(rows),
            "latest_date": latest_date,
            "available_dates": [r["date"] for r in dates_rows],
            "is_demo_data": True,
        }
    )


@api_bp.route("/prices/history", methods=["GET"])
def get_price_history():
    crop = request.args.get("crop", "Wheat").strip()
    mandi = request.args.get("mandi", "").strip()
    days = int(request.args.get("days", 45))

    conn = get_connection()
    if mandi and mandi.lower() != "all":
        query = """
            SELECT p.date, p.min_price, p.max_price, p.modal_price
            FROM prices p
            JOIN crops c ON p.crop_id = c.id
            JOIN mandis m ON p.mandi_id = m.id
            WHERE LOWER(c.name) = LOWER(?) AND LOWER(m.name) = LOWER(?)
            ORDER BY p.date ASC
        """
        rows = conn.execute(query, (crop, mandi)).fetchall()
    else:
        query = """
            SELECT p.date,
                   AVG(p.min_price) AS min_price,
                   AVG(p.max_price) AS max_price,
                   AVG(p.modal_price) AS modal_price
            FROM prices p
            JOIN crops c ON p.crop_id = c.id
            WHERE LOWER(c.name) = LOWER(?)
            GROUP BY p.date
            ORDER BY p.date ASC
        """
        rows = conn.execute(query, (crop,)).fetchall()

    # Also get latest price across mandis for market comparison on this crop
    latest_date = _get_latest_date(conn)
    market_rows = conn.execute(
        """
        SELECT m.name AS mandi_name, m.location, p.min_price, p.max_price, p.modal_price
        FROM prices p
        JOIN crops c ON p.crop_id = c.id
        JOIN mandis m ON p.mandi_id = m.id
        WHERE LOWER(c.name) = LOWER(?) AND p.date = ?
        ORDER BY p.modal_price DESC
        """,
        (crop, latest_date),
    ).fetchall()
    conn.close()

    df = pd.DataFrame([dict(r) for r in rows])
    if not df.empty and days > 0:
        df = df.tail(days).reset_index(drop=True)

    metrics = compute_price_history_metrics(df)

    return jsonify(
        {
            "crop": crop,
            "mandi": mandi if mandi else "All Mandis (Average)",
            "latest_date": latest_date,
            "series": metrics["series"],
            "summary": metrics["summary"],
            "market_comparison": [dict(r) for r in market_rows],
            "is_demo_data": True,
        }
    )


@api_bp.route("/markets/compare", methods=["GET"])
def compare_markets():
    crop = request.args.get("crop", "Wheat").strip()
    quantity = float(request.args.get("quantity", 10))
    storage_days = int(request.args.get("storage_days", 2))

    conn = get_connection()
    latest_date = _get_latest_date(conn)
    crop_row = conn.execute(
        "SELECT * FROM crops WHERE LOWER(name) = LOWER(?)", (crop,)
    ).fetchone()
    if not crop_row:
        conn.close()
        return jsonify({"error": f"Crop '{crop}' not found"}), 404

    rows = conn.execute(
        """
        SELECT m.id, m.name AS mandi_name, m.location, m.state, m.distance_km,
               m.transport_cost_per_quintal, m.storage_cost_per_quintal_day,
               p.min_price, p.max_price, p.modal_price, p.date
        FROM prices p
        JOIN mandis m ON p.mandi_id = m.id
        WHERE p.crop_id = ? AND p.date = ?
        ORDER BY p.modal_price DESC
        """,
        (crop_row["id"], latest_date),
    ).fetchall()
    conn.close()

    comparisons = []
    for r in rows:
        modal = float(r["modal_price"])
        gross_revenue = round(modal * quantity, 2)
        transport_cost = round(float(r["transport_cost_per_quintal"]) * quantity, 2)
        storage_cost = round(
            float(r["storage_cost_per_quintal_day"]) * storage_days * quantity, 2
        )
        net_revenue = round(gross_revenue - transport_cost - storage_cost, 2)
        comparisons.append(
            {
                "mandi_name": r["mandi_name"],
                "location": r["location"],
                "state": r["state"],
                "distance_km": r["distance_km"],
                "crop_name": crop_row["name"],
                "modal_price": modal,
                "min_price": float(r["min_price"]),
                "max_price": float(r["max_price"]),
                "quantity_quintals": quantity,
                "storage_days": storage_days,
                "gross_revenue": gross_revenue,
                "transport_cost": transport_cost,
                "storage_cost": storage_cost,
                "net_expected_revenue": net_revenue,
                "is_best_net_return": False,
            }
        )

    comparisons.sort(key=lambda x: x["net_expected_revenue"], reverse=True)
    if comparisons:
        comparisons[0]["is_best_net_return"] = True

    highest_nominal = max(comparisons, key=lambda x: x["modal_price"]) if comparisons else None
    best_net = comparisons[0] if comparisons else None

    return jsonify(
        {
            "crop": crop_row["name"],
            "date": latest_date,
            "quantity_quintals": quantity,
            "storage_days": storage_days,
            "comparisons": comparisons,
            "best_net_mandi": best_net["mandi_name"] if best_net else None,
            "highest_nominal_mandi": highest_nominal["mandi_name"] if highest_nominal else None,
            "is_demo_data": True,
        }
    )


@api_bp.route("/advisor/recommend", methods=["POST"])
def recommend_selling():
    payload = request.get_json(silent=True) or {}
    crop_name = str(payload.get("crop", "Tomato")).strip()
    mandi_name = str(payload.get("mandi", "Azadpur Mandi")).strip()
    quantity = float(payload.get("quantity_quintals", 10))
    holding_days = int(payload.get("holding_days", 7))
    custom_storage = payload.get("storage_cost_per_day")
    custom_transport = payload.get("transport_cost_per_quintal")

    conn = get_connection()
    crop_row = conn.execute(
        "SELECT * FROM crops WHERE LOWER(name) = LOWER(?)", (crop_name,)
    ).fetchone()
    if not crop_row:
        conn.close()
        return jsonify({"error": f"Crop '{crop_name}' not found"}), 404

    mandi_row = conn.execute(
        "SELECT * FROM mandis WHERE LOWER(name) = LOWER(?)", (mandi_name,)
    ).fetchone()
    if not mandi_row:
        conn.close()
        return jsonify({"error": f"Mandi '{mandi_name}' not found"}), 404

    rows = conn.execute(
        """
        SELECT date, min_price, max_price, modal_price
        FROM prices
        WHERE crop_id = ? AND mandi_id = ?
        ORDER BY date ASC
        """,
        (crop_row["id"], mandi_row["id"]),
    ).fetchall()
    conn.close()

    df = pd.DataFrame([dict(r) for r in rows])
    result = generate_selling_recommendation(
        df=df,
        crop_info=dict(crop_row),
        mandi_info=dict(mandi_row),
        quantity_quintals=quantity,
        holding_days=holding_days,
        custom_storage_cost_per_day=float(custom_storage) if custom_storage not in (None, "") else None,
        custom_transport_cost_per_quintal=float(custom_transport) if custom_transport not in (None, "") else None,
    )
    result["is_demo_data"] = True
    return jsonify(result)


@api_bp.route("/profit/calculate", methods=["POST"])
def calculate_profit():
    payload = request.get_json(silent=True) or {}
    crop_name = str(payload.get("crop", "Wheat")).strip()
    mandi_name = str(payload.get("mandi", "Azadpur Mandi")).strip()
    quantity = max(0.1, float(payload.get("quantity_quintals", 20)))
    selling_price = float(payload.get("selling_price", 0))
    transport_cost = float(payload.get("transport_cost", 0))
    storage_cost = float(payload.get("storage_cost", 0))
    other_expenses = float(payload.get("other_expenses", 0))
    storage_days = int(payload.get("storage_days", 5))

    gross_revenue = round(quantity * selling_price, 2)
    total_expenses = round(transport_cost + storage_cost + other_expenses, 2)
    net_profit = round(gross_revenue - total_expenses, 2)
    profit_margin_pct = round((net_profit / gross_revenue) * 100.0, 2) if gross_revenue > 0 else 0.0

    # Compare across all mandis for the same crop & quantity
    conn = get_connection()
    latest_date = _get_latest_date(conn)
    crop_row = conn.execute(
        "SELECT * FROM crops WHERE LOWER(name) = LOWER(?)", (crop_name,)
    ).fetchone()

    mandi_scenarios = []
    if crop_row and latest_date:
        rows = conn.execute(
            """
            SELECT m.name AS mandi_name, m.location, m.transport_cost_per_quintal,
                   m.storage_cost_per_quintal_day, p.modal_price
            FROM prices p
            JOIN mandis m ON p.mandi_id = m.id
            WHERE p.crop_id = ? AND p.date = ?
            ORDER BY m.distance_km ASC
            """,
            (crop_row["id"], latest_date),
        ).fetchall()

        for r in rows:
            is_selected = r["mandi_name"].lower() == mandi_name.lower()
            m_price = selling_price if is_selected and selling_price > 0 else float(r["modal_price"])
            m_gross = round(quantity * m_price, 2)
            m_trans = transport_cost if is_selected else round(float(r["transport_cost_per_quintal"]) * quantity, 2)
            m_store = storage_cost if is_selected else round(float(r["storage_cost_per_quintal_day"]) * storage_days * quantity, 2)
            m_other = other_expenses
            m_total_exp = round(m_trans + m_store + m_other, 2)
            m_net = round(m_gross - m_total_exp, 2)
            mandi_scenarios.append(
                {
                    "mandi_name": r["mandi_name"],
                    "location": r["location"],
                    "selling_price": m_price,
                    "gross_revenue": m_gross,
                    "total_expenses": m_total_exp,
                    "net_profit": m_net,
                    "is_selected": is_selected,
                }
            )
    conn.close()

    return jsonify(
        {
            "crop": crop_name,
            "mandi": mandi_name,
            "quantity_quintals": quantity,
            "selling_price": selling_price,
            "gross_revenue": gross_revenue,
            "transport_cost": transport_cost,
            "storage_cost": storage_cost,
            "other_expenses": other_expenses,
            "total_expenses": total_expenses,
            "net_profit": net_profit,
            "profit_margin_pct": profit_margin_pct,
            "mandi_scenarios": mandi_scenarios,
            "is_demo_data": True,
        }
    )


@api_bp.route("/dashboard", methods=["GET"])
def get_dashboard():
    location = request.args.get("location", "All").strip()
    conn = get_connection()
    latest_date = _get_latest_date(conn)

    total_crops = conn.execute("SELECT COUNT(*) AS cnt FROM crops").fetchone()["cnt"]
    total_mandis = conn.execute("SELECT COUNT(*) AS cnt FROM mandis").fetchone()["cnt"]

    # Today's (latest date) prices
    where_loc = ""
    params = [latest_date]
    if location and location.lower() != "all":
        where_loc = " AND (LOWER(m.location) = LOWER(?) OR LOWER(m.name) = LOWER(?))"
        params.extend([location, location])

    today_rows = conn.execute(
        f"""
        SELECT c.name AS crop_name, c.category, c.perishability, c.default_storage_cost_per_day,
               m.name AS mandi_name, m.location, m.transport_cost_per_quintal,
               p.min_price, p.max_price, p.modal_price, p.date, p.unit
        FROM prices p
        JOIN crops c ON p.crop_id = c.id
        JOIN mandis m ON p.mandi_id = m.id
        WHERE p.date = ? {where_loc}
        ORDER BY p.modal_price DESC
        """,
        params,
    ).fetchall()

    today_list = [dict(r) for r in today_rows]
    avg_price = (
        round(sum(r["modal_price"] for r in today_list) / len(today_list), 2)
        if today_list
        else 0.0
    )
    highest_record = today_list[0] if today_list else None

    # Crop-wise overview with 7-day movement
    crops_rows = conn.execute("SELECT * FROM crops ORDER BY name").fetchall()
    crop_overview = []
    for c in crops_rows:
        hist = conn.execute(
            """
            SELECT p.date, AVG(p.min_price) AS min_price, AVG(p.max_price) AS max_price,
                   AVG(p.modal_price) AS modal_price
            FROM prices p
            WHERE p.crop_id = ?
            GROUP BY p.date
            ORDER BY p.date ASC
            """,
            (c["id"],),
        ).fetchall()
        df = pd.DataFrame([dict(r) for r in hist])
        metrics = compute_price_history_metrics(df)
        s = metrics["summary"]
        crop_overview.append(
            {
                "crop_name": c["name"],
                "category": c["category"],
                "perishability": c["perishability"],
                "latest_modal_price": s["latest_price"],
                "ma_7": s["ma_7"],
                "ma_30": s["ma_30"],
                "change_7d_pct": s["change_7d_pct"],
                "lowest_price": s["lowest_price"],
                "highest_price": s["highest_price"],
            }
        )

    # Trend chart data for key crops (last 14 days)
    trend_rows = conn.execute(
        """
        SELECT p.date, c.name AS crop_name, ROUND(AVG(p.modal_price), 2) AS avg_modal
        FROM prices p
        JOIN crops c ON p.crop_id = c.id
        WHERE c.name IN ('Wheat', 'Tomato', 'Onion', 'Rice')
        GROUP BY p.date, c.name
        ORDER BY p.date ASC
        """
    ).fetchall()
    trend_df = pd.DataFrame([dict(r) for r in trend_rows])
    trend_chart = []
    if not trend_df.empty:
        pivoted = trend_df.pivot(index="date", columns="crop_name", values="avg_modal").tail(14)
        for dt, row in pivoted.iterrows():
            entry = {"date": dt}
            for col in pivoted.columns:
                entry[col] = round(float(row[col]), 2) if pd.notna(row[col]) else None
            trend_chart.append(entry)

    # Market comparison chart (latest date average across mandis for Wheat)
    market_chart_rows = conn.execute(
        """
        SELECT m.name AS mandi_name, ROUND(AVG(p.modal_price), 2) AS avg_modal,
               m.transport_cost_per_quintal
        FROM prices p
        JOIN mandis m ON p.mandi_id = m.id
        WHERE p.date = ?
        GROUP BY m.id
        ORDER BY avg_modal DESC
        """,
        (latest_date,),
    ).fetchall()

    # Advisor summary for Scenario A (Tomato) & Scenario B (Wheat) at Azadpur Mandi
    advisor_summaries = []
    default_mandi = conn.execute(
        "SELECT * FROM mandis WHERE name = 'Azadpur Mandi'"
    ).fetchone()
    if default_mandi:
        for sc_crop in ("Tomato", "Wheat", "Onion"):
            c_row = conn.execute(
                "SELECT * FROM crops WHERE name = ?", (sc_crop,)
            ).fetchone()
            if c_row:
                c_hist = conn.execute(
                    """
                    SELECT date, min_price, max_price, modal_price
                    FROM prices
                    WHERE crop_id = ? AND mandi_id = ?
                    ORDER BY date ASC
                    """,
                    (c_row["id"], default_mandi["id"]),
                ).fetchall()
                rec = generate_selling_recommendation(
                    df=pd.DataFrame([dict(r) for r in c_hist]),
                    crop_info=dict(c_row),
                    mandi_info=dict(default_mandi),
                    quantity_quintals=15,
                    holding_days=7,
                )
                advisor_summaries.append(
                    {
                        "crop": rec["crop"],
                        "mandi": rec["mandi"],
                        "recommendation": rec["recommendation"],
                        "confidence_level": rec["confidence_level"],
                        "current_price": rec["current_price"],
                        "change_7d_pct": rec["change_7d_pct"],
                        "primary_reason": rec["reasons"][0] if rec["reasons"] else "",
                    }
                )

    conn.close()

    return jsonify(
        {
            "latest_date": latest_date,
            "is_demo_data": True,
            "kpis": {
                "total_crops": total_crops,
                "total_mandis": total_mandis,
                "average_price": avg_price,
                "highest_price": highest_record["modal_price"] if highest_record else 0,
                "highest_price_crop": highest_record["crop_name"] if highest_record else "-",
                "highest_price_mandi": highest_record["mandi_name"] if highest_record else "-",
            },
            "crop_overview": crop_overview,
            "recent_prices": today_list[:10],
            "trend_chart": trend_chart,
            "market_comparison_chart": [dict(r) for r in market_chart_rows],
            "advisor_summaries": advisor_summaries,
        }
    )


@api_bp.route("/scenarios", methods=["GET"])
def get_demo_scenarios():
    return jsonify(
        {
            "is_demo_data": True,
            "scenarios": [
                {
                    "id": "scenario_a_tomato",
                    "label": "Scenario A: Tomato (Declining Trend)",
                    "description": "Demonstrates a perishable crop with a recent declining price trend where holding costs exceed likely upside.",
                    "crop": "Tomato",
                    "mandi": "Azadpur Mandi",
                    "quantity_quintals": 20,
                    "holding_days": 7,
                },
                {
                    "id": "scenario_b_wheat",
                    "label": "Scenario B: Wheat (Steady/Improving Trend)",
                    "description": "Demonstrates a low-perishability crop with steady upward momentum where waiting may be reasonable after storage costs.",
                    "crop": "Wheat",
                    "mandi": "Khanna Mandi",
                    "quantity_quintals": 30,
                    "holding_days": 7,
                },
            ],
        }
    )


@api_bp.route("/chat/status", methods=["GET"])
def chat_status():
    return jsonify(
        {
            "configured": bool(GEMINI_API_KEY),
            "model": GEMINI_MODEL,
        }
    )


@api_bp.route("/chat", methods=["POST"])
def chat():
    data = request.get_json(silent=True) or {}
    message = str(data.get("message", "")).strip()
    if not message:
        return jsonify({"error": "Message cannot be empty."}), 400

    previous_interaction_id = data.get("previous_interaction_id")
    if previous_interaction_id is not None:
        previous_interaction_id = str(previous_interaction_id).strip() or None

    api_key_override = request.headers.get("X-Gemini-Api-Key") or data.get("api_key")

    try:
        result = chat_with_gemini(
            message=message,
            previous_interaction_id=previous_interaction_id,
            api_key_override=api_key_override,
        )
        return jsonify(result)
    except ValueError as exc:
        return jsonify({"error": str(exc), "needs_api_key": True}), 400
    except Exception as exc:
        return jsonify({"error": f"Gemini request failed: {exc}"}), 502
