from google import genai

from config import GEMINI_API_KEY, GEMINI_MODEL
from database import get_connection


def _build_market_context() -> str:
    """Summarize latest MandiMitra crops, mandis, and modal prices for Gemini grounding."""
    conn = get_connection()
    try:
        latest_row = conn.execute("SELECT MAX(date) AS max_date FROM prices").fetchone()
        latest_date = latest_row["max_date"] if latest_row and latest_row["max_date"] else "N/A"

        crops = conn.execute(
            "SELECT name, category, perishability, default_storage_cost_per_day FROM crops ORDER BY name"
        ).fetchall()
        mandis = conn.execute(
            """
            SELECT name, location, state, distance_km,
                   transport_cost_per_quintal, storage_cost_per_quintal_day
            FROM mandis
            ORDER BY distance_km ASC
            """
        ).fetchall()
        prices = conn.execute(
            """
            SELECT c.name AS crop_name, m.name AS mandi_name,
                   p.min_price, p.max_price, p.modal_price
            FROM prices p
            JOIN crops c ON p.crop_id = c.id
            JOIN mandis m ON p.mandi_id = m.id
            WHERE p.date = ?
            ORDER BY c.name, m.name
            """,
            (latest_date,),
        ).fetchall()
    finally:
        conn.close()

    crop_lines = [
        f"- {c['name']} ({c['category']}, perishability: {c['perishability']}, default storage: ₹{c['default_storage_cost_per_day']}/qtl/day)"
        for c in crops
    ]
    mandi_lines = [
        f"- {m['name']} ({m['location']}, {m['state']}, {m['distance_km']} km, transport: ₹{m['transport_cost_per_quintal']}/qtl, storage: ₹{m['storage_cost_per_quintal_day']}/qtl/day)"
        for m in mandis
    ]
    price_lines = [
        f"- {p['crop_name']} @ {p['mandi_name']}: modal ₹{p['modal_price']}/qtl (min ₹{p['min_price']}, max ₹{p['max_price']})"
        for p in prices
    ]

    return (
        f"Latest market date: {latest_date} (Demo 45-day synthetic dataset, all prices in INR ₹ per quintal = 100 kg).\n\n"
        f"Tracked Crops:\n" + "\n".join(crop_lines) + "\n\n"
        f"Tracked Mandis:\n" + "\n".join(mandi_lines) + "\n\n"
        f"Latest Modal Prices ({latest_date}):\n" + "\n".join(price_lines)
    )


def _build_system_instruction() -> str:
    context = _build_market_context()
    return (
        "You are MandiMitra AI, a helpful, concise, farmer-friendly agricultural market assistant "
        "for Indian farmers. Help users interpret mandi prices, compare transport and storage costs, "
        "understand SELL NOW vs WAIT trade-offs, and calculate net expected returns in ₹ per quintal.\n\n"
        "Always be transparent that the underlying prices are from the MandiMitra demo dataset, "
        "avoid fabricating prices not present in the context, and keep answers practical and easy to read.\n\n"
        f"Current MandiMitra Market Context:\n{context}"
    )


def chat_with_gemini(
    message: str,
    previous_interaction_id: str | None = None,
    api_key_override: str | None = None,
) -> dict:
    """Send a multi-turn message to Gemini via the Interactions API."""
    api_key = (api_key_override or "").strip() or GEMINI_API_KEY
    if not api_key:
        raise ValueError(
            "GEMINI_API_KEY is not configured. Add it to backend/.env or provide a key in the chat settings."
        )

    client = genai.Client(api_key=api_key)
    kwargs = {
        "model": GEMINI_MODEL,
        "input": message,
        "system_instruction": _build_system_instruction(),
    }
    if previous_interaction_id:
        kwargs["previous_interaction_id"] = previous_interaction_id

    interaction = client.interactions.create(**kwargs)
    reply_text = interaction.output_text or "I could not generate a response. Please try again."
    return {
        "reply": reply_text,
        "interaction_id": interaction.id,
        "model": GEMINI_MODEL,
    }
