# Bridge AI – Universal Accessibility & Emergency Platform

> **Live Website (Render):** [https://bridge-ai.onrender.com](https://bridge-ai.onrender.com)  
> *(Connect this repo on Render via `render.yaml` to activate — update URL if Render adds a custom suffix.)*

AI-powered emergency dispatch, alphabet hand-gesture typing, live speech captions, and hands-free head/face control.

## Deploy to Render (Free)
1. Open https://dashboard.render.com → **New + → Blueprint** (or **Web Service**).
2. Connect **`singhsmriti82371-glitch/Bridge-AI`** and click **Apply / Deploy**.
3. Render reads `render.yaml` automatically and serves the PWA frontend, REST API, and live WebSocket dashboard (`/ws/dashboard`).

## Run Locally
```bash
pip install -r requirements.txt
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```
Open `http://127.0.0.1:8000` in Chrome or Edge.
