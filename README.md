# LIFE BRIDGE — polished full-stack prototype

A responsive, dashboard-first web application for inclusive emergency communication.

## What's included
- Premium responsive landing page and dedicated login/register flow
- Logged-in application shell with persistent sidebar navigation
- Overview dashboard with metrics, quick actions, recent alerts and trusted contacts
- Emergency SOS form with optional browser geolocation
- Trusted contact CRUD
- Alert history and prototype response monitor with status updates
- Camera preview + communication phrase board (gesture recognition is not implemented yet)
- Accessibility controls: larger/smaller text, high contrast, text-to-speech and browser speech-to-text
- Rule-based safety assistant (not medical diagnosis)
- Nearby assistance search using OpenStreetMap Overpass
- FastAPI backend and SQLite database automatically created on first run

## Database
No separate database installation is needed. SQLite is built into Python and the backend automatically creates
`backend/lifebridge.db`. This is appropriate for a local demo/MVP. For a real multi-user deployment, migrate to
PostgreSQL, implement migrations/backups, role-based access control, HTTPS and security monitoring.

## Run on Windows
1. Extract the ZIP.
2. Open PowerShell in the extracted `LIFE_BRIDGE_PRO` folder.
3. Run:

```powershell
py -m venv .venv
.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
.venv\Scripts\python.exe -m uvicorn backend.main:app --reload
```

4. Open http://127.0.0.1:8000
5. Register a new account. After login, you will enter the dashboard automatically.

API docs: http://127.0.0.1:8000/docs

## Notes and limitations
- This is a college/student prototype, not a certified emergency dispatch service or medical device.
- SOS records are saved in the app database and shown in the dashboard. No SMS, phone call, ambulance or police dispatch is sent.
- In India, call 112 for immediate emergency assistance.
- The gesture module currently provides a camera preview and phrase board. It is not a trained sign-language translation model.
- The assistant is rule-based and must not be used to diagnose or treat medical conditions.
- Nearby service results depend on OpenStreetMap data and public Overpass availability; verify results independently.
- The backend's response monitor is intentionally demo-level. Before deployment, add administrator roles, authorization checks, password hashing with a modern password-hashing library, secure sessions, rate limits, audit logging, privacy controls and security testing.
- Use HTTPS for deployed camera/geolocation features. Browser APIs may require localhost or HTTPS.
