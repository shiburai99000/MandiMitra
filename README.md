# MandiMitra — Smart Mandi Price Tracker & Farmer Selling Advisor

**Hackathon Problem ID:** RBU-HK-13

MandiMitra is an agricultural market intelligence web application designed to help Indian farmers track mandi prices, compare nearby markets on net expected return, analyze historical price movements, calculate net profit, and evaluate explainable selling recommendations.

> **DEMO DATA NOTICE:** Because live public mandi feeds are not connected in this prototype, MandiMitra uses a deterministic 45-day synthetic dataset (`backend/data/mandi_prices_demo.csv`) imported into SQLite. All demo screens and API responses are clearly labeled as demo data.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Tailwind CSS, Recharts, Lucide React, Vite
- **Backend:** Python Flask, Flask-CORS
- **Data Processing:** Pandas, NumPy
- **Database:** SQLite (`backend/mandimitra.db`)

---

## Project Structure

```text
├── backend/
│   ├── app.py              # Flask application entry point
│   ├── config.py           # Environment & database configuration
│   ├── database.py         # SQLite schema & CSV import pipeline
│   ├── seed_data.py        # Synthetic 45-day dataset generator & DB seeder
│   ├── analytics.py        # Moving averages, volatility & explainable advisor engine
│   ├── routes.py           # REST API endpoints (/api/*)
│   ├── requirements.txt    # Python dependencies
│   └── .env.example        # Sample environment variables
└── frontend/
    ├── src/
    │   ├── components/     # Layout, DemoBanner, LoadingState
    │   ├── pages/          # 7 application pages (Dashboard, Tracker, Comparison, Advisor, Calculator, History, About)
    │   ├── services/api.ts # Typed REST API client
    │   ├── types/          # TypeScript interfaces
    │   └── utils/format.ts # INR (₹) & date formatting
    ├── package.json
    └── vite.config.ts      # Vite dev server with /api proxy to Flask (:5000)
```

---

## Setup & Execution Instructions

### 1. Backend Setup

```bash
cd backend
pip install -r requirements.txt
python seed_data.py
python app.py
```

The Flask API server starts on `http://127.0.0.1:5000`.

### 2. Frontend Setup

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests directly to `http://127.0.0.1:5000`.

---

## REST API Endpoints

- `GET /api/health` — Service health & dataset metadata
- `GET /api/dashboard?location=All` — KPIs, crop overview, trend & market comparison charts, advisor summary
- `GET /api/crops` — Tracked crops (`Wheat`, `Rice`, `Tomato`, `Potato`, `Onion`, `Apple`, `Maize`)
- `GET /api/mandis` — Tracked mandis with distance, transport, and storage rates
- `GET /api/prices` — Search, filter (`crop`, `mandi`, `date`), and sort daily price records
- `GET /api/prices/history` — Daily history, 7-day & 30-day moving averages, min/max, % change
- `GET /api/markets/compare` — Net expected revenue comparison after transport & storage costs
- `POST /api/advisor/recommend` — Explainable rule-based `SELL NOW` / `WAIT` / `UNCERTAIN` recommendation
- `POST /api/profit/calculate` — Gross revenue, total expenses, net profit & multi-mandi scenario comparison
- `GET /api/scenarios` — Demonstration presets (Scenario A: Tomato, Scenario B: Wheat)
