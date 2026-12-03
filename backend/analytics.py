import numpy as np
import pandas as pd


def compute_price_history_metrics(df: pd.DataFrame) -> dict:
    """
    Compute daily moving averages (7-day, 30-day), price change %,
    highest/lowest prices, and volatility from a sorted price DataFrame.
    Expected columns: date, min_price, max_price, modal_price.
    """
    if df.empty:
        return {
            "series": [],
            "summary": {
                "record_count": 0,
                "latest_price": None,
                "ma_7": None,
                "ma_30": None,
                "highest_price": None,
                "lowest_price": None,
                "change_7d_pct": None,
                "change_30d_pct": None,
                "change_period_pct": None,
                "volatility_pct": None,
            },
        }

    work = df.sort_values("date").reset_index(drop=True).copy()
    work["ma_7"] = work["modal_price"].rolling(window=7, min_periods=1).mean().round(2)
    work["ma_30"] = work["modal_price"].rolling(window=30, min_periods=1).mean().round(2)

    latest_price = float(work["modal_price"].iloc[-1])
    first_price = float(work["modal_price"].iloc[0])

    def pct_change(old_val: float, new_val: float) -> float:
        if old_val == 0:
            return 0.0
        return round(((new_val - old_val) / old_val) * 100.0, 2)

    idx_7d = max(0, len(work) - 8)
    idx_30d = max(0, len(work) - 31)

    change_7d_pct = pct_change(float(work["modal_price"].iloc[idx_7d]), latest_price)
    change_30d_pct = pct_change(float(work["modal_price"].iloc[idx_30d]), latest_price)
    change_period_pct = pct_change(first_price, latest_price)

    recent_14 = work["modal_price"].tail(14)
    mean_14 = float(recent_14.mean()) if len(recent_14) > 0 else 0.0
    std_14 = float(recent_14.std(ddof=0)) if len(recent_14) > 1 else 0.0
    volatility_pct = round((std_14 / mean_14) * 100.0, 2) if mean_14 > 0 else 0.0

    series = []
    for _, row in work.iterrows():
        series.append(
            {
                "date": str(row["date"]),
                "min_price": round(float(row["min_price"]), 2),
                "max_price": round(float(row["max_price"]), 2),
                "modal_price": round(float(row["modal_price"]), 2),
                "ma_7": round(float(row["ma_7"]), 2),
                "ma_30": round(float(row["ma_30"]), 2),
            }
        )

    return {
        "series": series,
        "summary": {
            "record_count": int(len(work)),
            "latest_price": round(latest_price, 2),
            "ma_7": round(float(work["ma_7"].iloc[-1]), 2),
            "ma_30": round(float(work["ma_30"].iloc[-1]), 2),
            "highest_price": round(float(work["max_price"].max()), 2),
            "lowest_price": round(float(work["min_price"].min()), 2),
            "highest_modal": round(float(work["modal_price"].max()), 2),
            "lowest_modal": round(float(work["modal_price"].min()), 2),
            "change_7d_pct": change_7d_pct,
            "change_30d_pct": change_30d_pct,
            "change_period_pct": change_period_pct,
            "volatility_pct": volatility_pct,
        },
    }


def generate_selling_recommendation(
    df: pd.DataFrame,
    crop_info: dict,
    mandi_info: dict,
    quantity_quintals: float = 10.0,
    holding_days: int = 7,
    custom_storage_cost_per_day: float | None = None,
    custom_transport_cost_per_quintal: float | None = None,
) -> dict:
    """
    Explainable rule-based selling recommendation engine.
    Distinguishes historical observed trends from future predictions.
    Returns SELL NOW, WAIT, or UNCERTAIN with clear rationale and limitations.
    """
    quantity = max(0.1, float(quantity_quintals))
    days_wait = max(1, int(holding_days))

    storage_per_day = (
        float(custom_storage_cost_per_day)
        if custom_storage_cost_per_day is not None
        else float(crop_info["default_storage_cost_per_day"])
    )
    transport_per_qtl = (
        float(custom_transport_cost_per_quintal)
        if custom_transport_cost_per_quintal is not None
        else float(mandi_info["transport_cost_per_quintal"])
    )

    cost_of_waiting_per_qtl = round(storage_per_day * days_wait, 2)
    cost_of_waiting_total = round(cost_of_waiting_per_qtl * quantity, 2)
    transport_total = round(transport_per_qtl * quantity, 2)

    data_limitations = [
        "Analysis is based on historical synthetic/demo mandi records, not a guarantee of future prices.",
        "Sudden weather events, mandi arrivals, or government policy changes are not captured in historical price series.",
        "Confidence reflects historical signal consistency and data completeness, not predictive accuracy.",
    ]

    if df.empty or len(df) < 14:
        latest = float(df["modal_price"].iloc[-1]) if not df.empty else 0.0
        gross_now = round(latest * quantity, 2)
        net_now = round(gross_now - transport_total, 2)
        return {
            "crop": crop_info["name"],
            "mandi": mandi_info["name"],
            "quantity_quintals": quantity,
            "holding_days": days_wait,
            "recommendation": "UNCERTAIN",
            "confidence_level": "Low",
            "reasons": [
                f"Only {len(df)} day(s) of historical price records are available (at least 14 days needed for reliable trend comparison).",
                "Insufficient data to compare 7-day and 30-day moving averages.",
            ],
            "current_price": round(latest, 2),
            "ma_7": round(latest, 2) if not df.empty else None,
            "ma_30": round(latest, 2) if not df.empty else None,
            "recent_direction": "Insufficient Data",
            "change_7d_pct": 0.0,
            "change_30d_pct": 0.0,
            "volatility_pct": None,
            "estimated_cost_of_waiting": cost_of_waiting_total,
            "estimated_cost_of_waiting_per_quintal": cost_of_waiting_per_qtl,
            "transport_cost_total": transport_total,
            "estimated_gross_return_now": gross_now,
            "estimated_net_return": net_now,
            "data_limitations": data_limitations,
        }

    metrics = compute_price_history_metrics(df)
    summary = metrics["summary"]
    current_price = summary["latest_price"]
    ma_7 = summary["ma_7"]
    ma_30 = summary["ma_30"]
    change_7d_pct = summary["change_7d_pct"]
    change_30d_pct = summary["change_30d_pct"]
    volatility_pct = summary["volatility_pct"]

    gross_now = round(current_price * quantity, 2)
    net_now = round(gross_now - transport_total, 2)

    # Recent 7-day price change in ₹/quintal
    work = df.sort_values("date").reset_index(drop=True)
    price_7d_ago = float(work["modal_price"].iloc[max(0, len(work) - 8)])
    recent_delta_per_qtl = round(current_price - price_7d_ago, 2)

    # Determine direction label
    if change_7d_pct >= 1.2:
        recent_direction = "Upward"
    elif change_7d_pct <= -1.2:
        recent_direction = "Downward"
    else:
        recent_direction = "Sideways / Flat"

    perishability = crop_info.get("perishability", "Medium")
    reasons = []

    # Rule evaluation
    high_volatility = volatility_pct >= 5.5
    contradictory_signals = (ma_7 > ma_30 * 1.015 and change_7d_pct < -1.5) or (
        ma_7 < ma_30 * 0.985 and change_7d_pct > 1.5
    )

    if change_7d_pct <= -1.5 or (current_price < ma_7 * 0.99 and perishability in ("High", "Medium-High")):
        recommendation = "SELL NOW"
        confidence_level = "High" if (change_7d_pct <= -3.0 and current_price < ma_7) else "Moderate"
        reasons.append(
            f"Recent 7-day price movement is downward ({change_7d_pct:+.2f}%, {recent_delta_per_qtl:+.0f}/qtl), indicating weakening near-term prices."
        )
        reasons.append(
            f"Current modal price (₹{current_price:,.0f}/qtl) is below the 7-day moving average (₹{ma_7:,.0f}/qtl)."
        )
        reasons.append(
            f"Waiting {days_wait} days adds ₹{cost_of_waiting_per_qtl:,.0f}/qtl (₹{cost_of_waiting_total:,.0f} total) in storage costs; with {perishability.lower()} perishability, holding risks further value loss."
        )
    elif high_volatility or contradictory_signals:
        recommendation = "UNCERTAIN"
        confidence_level = "Low"
        if high_volatility:
            reasons.append(
                f"Recent 14-day price volatility is elevated at {volatility_pct:.2f}% (above 5.5% threshold), making short-term direction unreliable."
            )
        if contradictory_signals:
            reasons.append(
                f"Short-term and medium-term signals conflict: 7-day average is ₹{ma_7:,.0f}/qtl vs 30-day average ₹{ma_30:,.0f}/qtl, while the last 7 days moved {change_7d_pct:+.2f}%."
            )
        reasons.append(
            f"Waiting {days_wait} days will incur an estimated ₹{cost_of_waiting_per_qtl:,.0f}/qtl (₹{cost_of_waiting_total:,.0f} total) in storage costs without a clear trend advantage."
        )
    elif (
        change_7d_pct >= 1.2
        and ma_7 >= ma_30
        and perishability != "High"
        and recent_delta_per_qtl > cost_of_waiting_per_qtl
    ):
        recommendation = "WAIT"
        confidence_level = "High" if (volatility_pct < 2.5 and change_30d_pct > 3.0) else "Moderate"
        reasons.append(
            f"Prices show a steady upward historical trend: +{change_7d_pct:.2f}% over the last 7 days and +{change_30d_pct:.2f}% over 30 days."
        )
        reasons.append(
            f"7-day moving average (₹{ma_7:,.0f}/qtl) is above the 30-day moving average (₹{ma_30:,.0f}/qtl), with low volatility ({volatility_pct:.2f}%)."
        )
        reasons.append(
            f"Recent 7-day gain (₹{recent_delta_per_qtl:,.0f}/qtl) exceeds the estimated {days_wait}-day storage cost of ₹{cost_of_waiting_per_qtl:,.0f}/qtl (₹{cost_of_waiting_total:,.0f} total)."
        )
    else:
        # Neutral / storage cost exceeds recent upward pace
        if recent_delta_per_qtl <= cost_of_waiting_per_qtl:
            recommendation = "SELL NOW"
            confidence_level = "Moderate"
            reasons.append(
                f"Estimated {days_wait}-day storage cost (₹{cost_of_waiting_per_qtl:,.0f}/qtl) exceeds or matches recent 7-day price movement (₹{recent_delta_per_qtl:+,.0f}/qtl)."
            )
            reasons.append(
                f"Current price (₹{current_price:,.0f}/qtl) offers a predictable net return of ₹{net_now:,.0f} after ₹{transport_total:,.0f} transport cost."
            )
        else:
            recommendation = "UNCERTAIN"
            confidence_level = "Low"
            reasons.append(
                f"Price movement is modest ({change_7d_pct:+.2f}% in 7 days) and does not strongly favor either immediate sale or extended holding."
            )

    return {
        "crop": crop_info["name"],
        "mandi": mandi_info["name"],
        "perishability": perishability,
        "quantity_quintals": quantity,
        "holding_days": days_wait,
        "recommendation": recommendation,
        "confidence_level": confidence_level,
        "reasons": reasons,
        "current_price": round(current_price, 2),
        "ma_7": round(ma_7, 2),
        "ma_30": round(ma_30, 2),
        "recent_direction": recent_direction,
        "change_7d_pct": change_7d_pct,
        "change_30d_pct": change_30d_pct,
        "volatility_pct": volatility_pct,
        "estimated_cost_of_waiting": cost_of_waiting_total,
        "estimated_cost_of_waiting_per_quintal": cost_of_waiting_per_qtl,
        "transport_cost_total": transport_total,
        "estimated_gross_return_now": gross_now,
        "estimated_net_return": net_now,
        "data_limitations": data_limitations,
    }
