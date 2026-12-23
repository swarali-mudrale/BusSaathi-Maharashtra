# BusSaathi Maharashtra

A local-first Maharashtra bus operations and passenger-information demo. The existing Flask application remains the default runnable version. A separate React + TypeScript starter is included in `frontend/` for gradual frontend modernization.

> **Important:** Bus positions, routes, delays, depot spares and the machine-learning training samples are demo/simulated data. This project is not connected to MSRTC and is not an official MSRTC product. The map uses approximate town coordinates. It does not provide live GPS, road-routing ETAs, real ticket issuance or real payments.

## 1. Run the existing Flask application

Requires Python 3.10 or newer (Python 3.11/3.12 is a good choice for broad scientific-package compatibility).

### Windows

```powershell
cd BusSaathi
py -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python app.py
```

### macOS / Linux

```bash
cd BusSaathi
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python app.py
```

Open `http://127.0.0.1:5000`.

The Flask application prints demo passwords for `admin`, `driver`, `depot`, and `passenger` when the corresponding environment variables are not configured. Set the passwords in your environment before starting the app. For local development, you can also export the variables directly in the terminal. Do not publish generated demo passwords or use this configuration for a public production deployment.

## 2. New features added

- Fixed the missing `math` import used by route-distance calculations.
- Uses one application-relative SQLite database path instead of a separate working-directory database.
- Saves booking references and booking-seat records in SQLite. Seat availability is still tied to an in-memory simulated trip; completed/restarted demo trips are not a production ticket inventory.
- Added route search across the demo town network. Distances are approximate coordinate-based estimates, not road distances.
- Added `depot` and `passenger` demo roles alongside `admin` and `driver`.
- Added depot summary, booking-history, notifications/activity, analytics and health APIs.
- Added local rule-based Saathi assistant summaries. This is not an LLM integration.
- Added administrator route creation with SQLite persistence.
- Added an optional Leaflet + OpenStreetMap overview and Chart.js delay chart. The original animated schematic map remains available.
- Added a basic PWA manifest and service-worker shell cache.
- Added a separate React + TypeScript modernization starter in `frontend/`.

## 3. React modernization starter (optional)

This does not replace the Flask UI. It is a separate frontend starter that uses React, TypeScript, Vite, Tailwind CSS, Motion, GSAP, Leaflet, Recharts, Lucide and TanStack Query. It proxies `/api` requests to the Flask server during development.

Start Flask in one terminal, then in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the Vite address shown in the terminal (normally `http://localhost:5173`). To create a frontend build:

```bash
npm run build
```

The starter also lists optional packages for Lottie, Rive, Three.js and React Three Fiber. Those packages are included as extension points; no 3D scene or Lottie/Rive animation has been implemented yet.

## 4. API overview

| Endpoint | Purpose | Access |
|---|---|---|
| `GET /api/health` | Basic health check | Public |
| `GET /api/state` | Demo buses, cities, routes and activity | Public |
| `GET /api/search?from=Mumbai&to=Pune` | Approximate town-to-town route search | Public |
| `GET /api/bookings` | Recent demo booking ledger | Public demo endpoint |
| `POST /api/book/<bus_id>` | Reserve seats for the current simulated trip | Public demo endpoint |
| `GET /api/notifications` | Recent system activity messages | Public demo endpoint |
| `GET /api/analytics` | Fleet and booking summary | Public |
| `GET /api/depot/summary` | Depot information | Admin/depot role |
| `POST /api/assistant` | Rule-based fleet question answering | Public demo endpoint |
| `GET/POST /api/admin/routes` | View/add demo routes | Admin role |
| `POST /api/login` | Staff/passenger demo login | Public |
| `POST /api/logout` | End current session | Public |

## 5. Database

SQLite database file: `bussaathi.db` in this project folder. Back it up before deleting or replacing it. The database stores activity, booking records, booking-seat claims and administrator-created routes.

## 6. Current limitations and required external setup

See `docs/TECHNOLOGY_STATUS.md`, `docs/ROADMAP.md` and `integrations/README.md`. In particular, real GPS tracking, MSRTC data, road-routing traffic, AI provider APIs, payment gateways, SMS/email delivery, push notifications, production authentication, cloud deployment and monitoring require provider accounts, credentials, configuration and further testing.

This is an educational/demo project, not a production transport or payment system. Do not use it to make actual travel, safety, dispatch or payment decisions.
