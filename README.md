# Bridge AI – Universal Accessibility & Emergency Platform

> **Live Website (Render):** [https://bridge-ai-dvvy.onrender.com](https://bridge-ai-dvvy.onrender.com)

AI-powered emergency dispatch, alphabet hand-gesture typing, live speech captions, and hands-free head/face control — built as a responsive PWA.

## Key Features
- **Quad-Accessibility Modes:** Blind (Audio + Voice), Deaf (Visual + Live Captions), Non-Verbal (Sign + Tap Speak), and No-Hands (Head/Face + Voice)
- **Live Emergency Dispatch:** Real-time WebSocket dashboard (`/ws/dashboard`) with GPS SOS alerts and bystander flash cards
- **Installable PWA:** Includes `manifest.json` and service worker (`sw.js`)

## Demo Note
Contacts and alerts are currently stored in memory for fast hackathon demos — data resets when the Render Free-tier instance sleeps or redeploys.

## Deploy to Render (Free)
1. Open https://dashboard.render.com → **New + → Blueprint** (or **Web Service**).
2. Connect **`singhsmriti82371-glitch/Bridge-AI`** and click **Apply / Deploy**.
3. Render reads `render.yaml` automatically and serves the PWA frontend, REST API, and live WebSocket dashboard.

## Run Locally
```bash
pip install -r requirements.txt
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```
Open `http://127.0.0.1:8000` in Chrome or Edge.
