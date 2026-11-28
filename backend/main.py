from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"

app = FastAPI(title="Bridge AI")
app.mount("/static", StaticFiles(directory=str(FRONTEND_DIR)), name="static")

SOS_STORE: List[dict] = []

class Contact(BaseModel):
    name: str
    phone: str

class SOSCreate(BaseModel):
    name: str
    profile: str
    message: str
    source: str
    lat: float
    lon: float
    contacts: Optional[List[Contact]] = []

@app.get("/")
def serve_index():
    return FileResponse(str(FRONTEND_DIR / "index.html"))

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/api/sos")
def send_sos(payload: SOSCreate):
    now = datetime.now(timezone.utc).isoformat()
    alert_id = f"SOS-{int(datetime.now(timezone.utc).timestamp() * 1000) % 1000000}"
    record = {
        "alert_id": alert_id,
        "name": payload.name,
        "profile": payload.profile,
        "message": payload.message,
        "source": payload.source,
        "lat": payload.lat,
        "lon": payload.lon,
        "direction": "OUTGOING",
        "status": "SENT_TO_CONTACTS_AND_112",
        "incoming_reply": "Dispatch received — tracking live GPS",
        "created_at": now,
        "updated_at": now,
    }
    SOS_STORE.insert(0, record)
    return record

@app.get("/api/sos/updates")
def get_sos_updates():
    return {"alerts": SOS_STORE[:25]}

@app.post("/api/sos/{alert_id}/ack")
def ack_sos(alert_id: str, reply_text: str = "Responder acknowledged & en route"):
    for item in SOS_STORE:
        if item["alert_id"] == alert_id:
            item["direction"] = "INCOMING_RESPONSE"
            item["status"] = "RESPONDED"
            item["incoming_reply"] = reply_text
            item["updated_at"] = datetime.now(timezone.utc).isoformat()
            return item
    raise HTTPException(status_code=404, detail="Alert not found")

