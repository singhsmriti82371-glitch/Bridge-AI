from datetime import datetime
from typing import List, Optional
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
import uuid

app = FastAPI(title="LIFE BRIDGE API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- In-Memory MVP Store (Replace with PostgreSQL in production) ---
contacts_db = [
    {"id": "c1", "name": "Priya Sharma (Sister)", "phone": "+91-9876543210", "relation": "Family"},
    {"id": "c2", "name": "Dr. Rajesh Verma", "phone": "+91-9123456789", "relation": "Doctor"},
]

alerts_db = [
    {
        "id": "LB001",
        "user_name": "Aarav Patel",
        "category": "Medical",
        "status": "Active",
        "latitude": 21.1938,
        "longitude": 81.3509,
        "message": "Difficulty breathing. Need immediate assistance.",
        "timestamp": "2026-11-28 11:30:00",
    }
]

# --- WebSocket Connection Manager for Real-Time Dashboard ---
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                pass

manager = ConnectionManager()

# --- Schemas ---
class ContactCreate(BaseModel):
    name: str
    phone: str
    relation: str

class SOSCreate(BaseModel):
    user_name: str = "Anonymous User"
    category: str = "Medical"
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    message: str = "Emergency SOS triggered via LIFE BRIDGE"

class StatusUpdate(BaseModel):
    status: str

class AssistantQuery(BaseModel):
    text: str
    language: str = "en"

# --- API Routes ---
@app.get("/api/contacts")
def get_contacts():
    return contacts_db

@app.post("/api/contacts")
def add_contact(contact: ContactCreate):
    new_contact = {"id": str(uuid.uuid4())[:6], **contact.dict()}
    contacts_db.append(new_contact)
    return new_contact

@app.delete("/api/contacts/{contact_id}")
def delete_contact(contact_id: str):
    global contacts_db
    contacts_db = [c for c in contacts_db if c["id"] != contact_id]
    return {"deleted": contact_id}

@app.get("/api/alerts")
def get_alerts():
    return alerts_db

@app.post("/api/sos")
async def trigger_sos(sos: SOSCreate):
    alert_id = f"LB{len(alerts_db) + 1:03d}"
    new_alert = {
        "id": alert_id,
        "user_name": sos.user_name,
        "category": sos.category,
        "status": "Active",
        "latitude": sos.latitude,
        "longitude": sos.longitude,
        "message": sos.message,
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    }
    alerts_db.insert(0, new_alert)
    await manager.broadcast({"type": "NEW_ALERT", "alert": new_alert})
    return {
        "alert": new_alert,
        "notified_contacts": contacts_db,
        "disclaimer": "Alert dispatched to registered emergency contacts. Call 112 for public emergency services."
    }

@app.patch("/api/alerts/{alert_id}")
async def update_alert_status(alert_id: str, payload: StatusUpdate):
    for alert in alerts_db:
        if alert["id"] == alert_id:
            alert["status"] = payload.status
            await manager.broadcast({"type": "UPDATE_ALERT", "alert": alert})
            return alert
    raise HTTPException(status_code=404, detail="Alert not found")

@app.post("/api/assistant")
def ai_emergency_assistant(query: AssistantQuery):
    text = query.text.lower()
    if any(w in text for w in ["breath", "chest", "heart", "unconscious", "bleed", "सांस", "दर्द"]):
        return {
            "category": "Medical",
            "urgency": "HIGH",
            "advice": (
                "1. Stay calm and sit upright in a comfortable position.\n"
                "2. Loosen any tight clothing.\n"
                "3. Do not attempt to drive yourself.\n"
                "4. Trigger the SOS Alert below to notify your contacts and call 112 immediately."
            ),
            "emergency_number": "112 (National Emergency) / 108 (Ambulance)",
            "disclaimer": "AI guidance is not a medical diagnosis. Contact professional emergency services immediately."
        }
    elif any(w in text for w in ["accident", "crash", "fall", "fire", "दुर्घटना", "आग"]):
        return {
            "category": "Accident",
            "urgency": "HIGH",
            "advice": (
                "1. Move to a safe location away from traffic or hazards if possible.\n"
                "2. Check for injuries before moving.\n"
                "3. Trigger SOS to share your exact GPS coordinates with your contacts."
            ),
            "emergency_number": "112 (Police / Fire / Rescue)",
            "disclaimer": "Ensure personal safety first and contact local authorities."
        }
    else:
        return {
            "category": "Accessibility",
            "urgency": "MODERATE",
            "advice": (
                "I am ready to help you communicate or send an alert. You can use the Sign Translator, "
                "say 'Send SOS', or press the red SOS button to share your live location."
            ),
            "emergency_number": "112",
            "disclaimer": "LIFE BRIDGE connects you to your registered contacts."
        }

@app.websocket("/ws/dashboard")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)

# Serve Frontend
app.mount("/static", StaticFiles(directory="frontend"), name="static")

@app.get("/")
def serve_index():
    return FileResponse("frontend/index.html")
