import os
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.environ.get("MANDIMITRA_DB_PATH", os.path.join(BASE_DIR, "mandimitra.db"))
CSV_DATA_PATH = os.environ.get(
    "MANDIMITRA_CSV_PATH", os.path.join(BASE_DIR, "data", "mandi_prices_demo.csv")
)
PORT = int(os.environ.get("PORT", 5000))
DEBUG = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-4-hydrogen").strip() or "gemini-4-hydrogen"
