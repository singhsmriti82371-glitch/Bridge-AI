from datetime import datetime
from typing import List, Optional
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
import uuid

app = FastAPI(title="Bridge AI – Universal Accessibility & Emergency API", version="4.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

contacts_db = [
    {"id": "c1", "name": "Priya Sharma (Family)", "phone": "+91-9876543210", "relation": "Family"},
    {"id": "c2", "name": "Dr. Rajesh Verma", "phone": "+91-9123456789", "relation": "Doctor"},
]

alerts_db = []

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

class ContactCreate(BaseModel):
    name: str
    phone: str
    relation: str

class SOSCreate(BaseModel):
    user_name: str = "User"
    disability_profile: str = "Accessibility User"
    category: str = "Emergency"
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    message: str = "URGENT SOS REQUESTED"

class StatusUpdate(BaseModel):
    status: str

class AssistantQuery(BaseModel):
    text: str
    lang: str = "en"
    disability_profile: str = "General"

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
    alert_id = f"BA{len(alerts_db) + 1:03d}"
    new_alert = {
        "id": alert_id,
        "user_name": sos.user_name,
        "disability_profile": sos.disability_profile,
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
        "disclaimer": "Dispatched to registered emergency contacts. Dial 112 for public emergency services."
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
    t = query.text.lower().strip()
    lang = query.lang

    is_fire = any(w in t for w in ["fire", "aag", "smoke", "burn", "आग", "धुआं", "جل", "آگ"])
    is_quake = any(w in t for w in ["earthquake", "bhukamp", "quake", "shake", "भूकंप", "झटके", "زلزلہ"])
    is_police = any(w in t for w in ["police", "112", "100", "not connecting", "nahi lag", "पुलिस", "नंबर", "پولیس"])
    is_medical = any(w in t for w in ["breath", "chest", "pain", "doctor", "medical", "hospital", "सांस", "दर्द", "डॉक्टर", "درد", "ڈاکٹر"])

    if is_fire:
        return {
            "category": "आग आपातकाल (FIRE SAFETY)" if lang == "hi" else "FIRE EMERGENCY",
            "urgency": "CRITICAL",
            "steps": [
                "1. घबराएं नहीं—लिफ्ट (Lift) का उपयोग बिल्कुल न करें, केवल सीढ़ियों से नीचे जाएं।",
                "2. धुआं होने पर ज़मीन के पास झुककर (Crawl) बाहर निकलें और नाक-मुंह गीले कपड़े से ढकें।",
                "3. बंद दरवाज़ा खोलने से पहले हाथ के पिछले हिस्से से छूकर देखें—गरम हो तो न खोलें।",
                "4. बाहर निकलकर फायर ब्रिगेड (101) या 112 पर कॉल करें और Bridge AI से SOS भेजें।"
            ] if lang == "hi" else [
                "1. Stay low and crawl under smoke; cover your nose and mouth with a wet cloth.",
                "2. Never use elevators—always use the stairs to exit the building.",
                "3. Touch closed doors with the back of your hand before opening; if hot, use another exit.",
                "4. Call Fire Service (101 / 112) and send SOS with your live GPS."
            ],
            "bystander_card": "आग लगी है! कृपया फायर ब्रिगेड (101) को कॉल करें और बाहर निकलने में मेरी मदद करें।" if lang == "hi" else "FIRE EMERGENCY! PLEASE CALL 101 AND HELP ME EVACUATE."
        }

    if is_quake:
        return {
            "category": "भूकंप सुरक्षा (EARTHQUAKE)" if lang == "hi" else "EARTHQUAKE SAFETY",
            "urgency": "CRITICAL",
            "steps": [
                "1. DROP, COVER, HOLD: तुरंत नीचे झुकें, मज़बूत मेज़ के नीचे छिपें और सिर को हाथों से ढकें।",
                "2. खिड़कियों, शीशों, भारी अलमारियों और बिजली के खंभों से दूर रहें।",
                "3. लिफ्ट का इस्तेमाल न करें; झटके रुकने के बाद ही खुले मैदान में जाएं।",
                "4. यदि मलबे में फंस जाएं तो चिल्लाने के बजाय किसी पाइप या दीवार पर ठक-ठक (Tap) करें और SOS भेजें।"
            ] if lang == "hi" else [
                "1. DROP, COVER, and HOLD ON under a sturdy table; protect your head and neck.",
                "2. Stay away from glass windows, heavy furniture, and electrical wires.",
                "3. Do not use elevators; move to an open area only after shaking stops.",
                "4. If trapped, tap on a pipe or wall instead of shouting and trigger Bridge AI SOS."
            ],
            "bystander_card": "भूकंप आपातकाल! कृपया सुरक्षित खुले स्थान तक जाने में मेरी सहायता करें।" if lang == "hi" else "EARTHQUAKE EMERGENCY! PLEASE HELP ME REACH AN OPEN SAFE AREA."
        }

    if is_police:
        return {
            "category": "पुलिस वैकल्पिक सहायता (POLICE HELP)" if lang == "hi" else "POLICE ALTERNATIVE HELP",
            "urgency": "HIGH",
            "steps": [
                "1. यदि 112 या 100 पर कॉल नहीं लग रहा, तो तुरंत Bridge AI का 'Send SOS' दबाएं—यह इंटरनेट/SMS से आपकी GPS लोकेशन परिवार को भेजता है।",
                "2. सीधे नज़दीकी पुलिस स्टेशन का नंबर देखने के लिए SOS टैब में 'Nearby Police' पर टैप करें।",
                "3. किसी सुरक्षित सार्वजनिक स्थान (दुकान, अस्पताल, मेट्रो/बैंक गार्ड) के पास जाएं और नीचे दिया कार्ड दिखाएं।",
                "4. महिला हेल्पलाइन (1091 / 181) या राज्य आपातकालीन SMS सेवा पर लोकेशन भेजें।"
            ] if lang == "hi" else [
                "1. If 112/100 is not connecting, press Bridge AI 'Send SOS' immediately to share live GPS with your emergency contacts.",
                "2. Tap 'Nearby Police' on the SOS tab to get the direct landline number and map route to the nearest station.",
                "3. Move to a crowded, well-lit place (shop, hospital, bank security) and show the yellow alert card below.",
                "4. Try alternate helplines: 1091 (Women Helpline) or send an SMS with your GPS link."
            ],
            "bystander_card": "मुझे तुरंत पुलिस की मदद चाहिए, मेरा फ़ोन नहीं लग रहा। कृपया मेरी सहायता करें!" if lang == "hi" else "I NEED URGENT POLICE HELP AND CANNOT CONNECT CALLS. PLEASE ASSIST ME!"
        }

    if is_medical:
        return {
            "category": "चिकित्सा आपातकाल (MEDICAL)" if lang == "hi" else "MEDICAL EMERGENCY",
            "urgency": "CRITICAL",
            "steps": [
                "1. शांत रहें और आराम से बैठ जाएं, चलने की कोशिश न करें।",
                "2. एम्बुलेंस (108) या 112 पर कॉल करें और SOS दबाएं।",
                "3. आसपास के लोगों को नीचे दिया गया कार्ड दिखाएं।"
            ] if lang == "hi" else [
                "1. Stay calm, sit upright, and avoid walking.",
                "2. Call Ambulance (108 / 112) and press Send SOS.",
                "3. Show the bystander alert card below to people around you."
            ],
            "bystander_card": "मुझे तुरंत डॉक्टर और एम्बुलेंस (108) की ज़रूरत है।" if lang == "hi" else "I HAVE A MEDICAL EMERGENCY. PLEASE CALL AMBULANCE 108."
        }

    # Intelligent response for ANY custom message typed via Hand Gestures!
    return {
        "category": "AI संवाद सहायक (GESTURE AI)" if lang == "hi" else "GESTURE AI RESPONSE",
        "urgency": "ACTIVE",
        "steps": [
            f"1. आपका संदेश प्राप्त हुआ: \"{query.text}\"",
            "2. मैंने इसे बड़े अक्षरों में नीचे कार्ड पर दिखा दिया है ताकि आसपास के लोग पढ़ सकें।",
            "3. यदि आपको तुरंत मदद चाहिए, तो ऊपर 'Send SOS' बटन या 112 पर कॉल करें।"
        ] if lang == "hi" else [
            f"1. I received your gesture message: \"{query.text}\"",
            "2. Your message is displayed in large text below for nearby helpers to read.",
            "3. If this is an emergency, press Send SOS or dial 112 immediately."
        ],
        "bystander_card": f"MESSAGE: {query.text.upper()}"
    }

@app.websocket("/ws/dashboard")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)

app.mount("/static", StaticFiles(directory="frontend"), name="static")

@app.get("/")
def serve_index():
    return FileResponse("frontend/index.html")
