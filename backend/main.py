from fastapi import FastAPI, HTTPException, Header
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from pathlib import Path
import sqlite3, hashlib, secrets, datetime, json

BASE = Path(__file__).resolve().parent.parent
DB = Path(__file__).resolve().parent / "lifebridge.db"
FRONTEND = BASE / "frontend"
app = FastAPI(title="LIFE BRIDGE API", version="1.0.0")

def connect():
    c = sqlite3.connect(DB)
    c.row_factory = sqlite3.Row
    return c

def init_db():
    with connect() as c:
        c.executescript("""
        CREATE TABLE IF NOT EXISTS users(
            id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL,
            token TEXT, created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS contacts(
            id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL,
            name TEXT NOT NULL, phone TEXT NOT NULL, relation TEXT DEFAULT '',
            FOREIGN KEY(user_id) REFERENCES users(id)
        );
        CREATE TABLE IF NOT EXISTS alerts(
            id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL,
            category TEXT NOT NULL, message TEXT DEFAULT '',
            lat REAL, lon REAL, status TEXT DEFAULT 'Active',
            created_at TEXT NOT NULL,
            FOREIGN KEY(user_id) REFERENCES users(id)
        );
        """)

@app.on_event("startup")
def startup():
    init_db()

class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: str
    password: str = Field(min_length=6, max_length=128)

class LoginIn(BaseModel):
    email: str
    password: str

class ContactIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    phone: str = Field(min_length=5, max_length=30)
    relation: str = ""

class AlertIn(BaseModel):
    category: str = "General"
    message: str = ""
    lat: float | None = None
    lon: float | None = None

class StatusIn(BaseModel):
    status: str

def pw_hash(p):
    return hashlib.sha256(("lifebridge-demo-" + p).encode()).hexdigest()

def current_user(authorization):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Please log in first.")
    token = authorization.split(" ", 1)[1]
    with connect() as c:
        row = c.execute("SELECT id,name,email FROM users WHERE token=?", (token,)).fetchone()
    if not row:
        raise HTTPException(401, "Session expired. Please log in again.")
    return dict(row)

@app.get("/")
def home():
    return FileResponse(FRONTEND / "index.html")

app.mount("/static", StaticFiles(directory=FRONTEND), name="static")

@app.get("/api/health")
def health():
    return {"ok": True, "service": "LIFE BRIDGE", "database": "SQLite"}

@app.post("/api/register")
def register(data: RegisterIn):
    email = data.email.strip().lower()
    if "@" not in email:
        raise HTTPException(400, "Enter a valid email address.")
    try:
        with connect() as c:
            c.execute("INSERT INTO users(name,email,password_hash,created_at) VALUES(?,?,?,?)",
                      (data.name.strip(), email, pw_hash(data.password), datetime.datetime.now().isoformat(timespec="seconds")))
    except sqlite3.IntegrityError:
        raise HTTPException(409, "This email is already registered.")
    return {"message": "Account created. Please log in."}

@app.post("/api/login")
def login(data: LoginIn):
    with connect() as c:
        row = c.execute("SELECT id,name,email FROM users WHERE email=? AND password_hash=?",
                        (data.email.strip().lower(), pw_hash(data.password))).fetchone()
        if not row:
            raise HTTPException(401, "Incorrect email or password.")
        token = secrets.token_urlsafe(32)
        c.execute("UPDATE users SET token=? WHERE id=?", (token, row["id"]))
    return {"token": token, "user": {"id": row["id"], "name": row["name"], "email": row["email"]}}

@app.get("/api/me")
def me(authorization: str | None = Header(default=None)):
    return current_user(authorization)

@app.post("/api/logout")
def logout(authorization: str | None = Header(default=None)):
    u = current_user(authorization)
    with connect() as c:
        c.execute("UPDATE users SET token=NULL WHERE id=?", (u["id"],))
    return {"message": "Logged out."}

@app.get("/api/contacts")
def get_contacts(authorization: str | None = Header(default=None)):
    u = current_user(authorization)
    with connect() as c:
        rows = c.execute("SELECT id,name,phone,relation FROM contacts WHERE user_id=? ORDER BY id DESC", (u["id"],)).fetchall()
    return [dict(r) for r in rows]

@app.post("/api/contacts")
def add_contact(data: ContactIn, authorization: str | None = Header(default=None)):
    u = current_user(authorization)
    with connect() as c:
        cur = c.execute("INSERT INTO contacts(user_id,name,phone,relation) VALUES(?,?,?,?)",
                        (u["id"], data.name, data.phone, data.relation))
        cid = cur.lastrowid
    return {"id": cid, **data.model_dump()}

@app.delete("/api/contacts/{contact_id}")
def delete_contact(contact_id: int, authorization: str | None = Header(default=None)):
    u = current_user(authorization)
    with connect() as c:
        cur = c.execute("DELETE FROM contacts WHERE id=? AND user_id=?", (contact_id, u["id"]))
    if not cur.rowcount:
        raise HTTPException(404, "Contact not found.")
    return {"message": "Contact deleted."}

@app.post("/api/alerts")
def create_alert(data: AlertIn, authorization: str | None = Header(default=None)):
    u = current_user(authorization)
    with connect() as c:
        cur = c.execute("""INSERT INTO alerts(user_id,category,message,lat,lon,created_at)
                           VALUES(?,?,?,?,?,?)""",
                        (u["id"], data.category, data.message, data.lat, data.lon,
                         datetime.datetime.now().isoformat(timespec="seconds")))
        aid = cur.lastrowid
    return {"id": aid, "status": "Active", "message": "SOS saved in LIFE BRIDGE dashboard. This demo does not dispatch emergency services."}

@app.get("/api/alerts")
def get_alerts(authorization: str | None = Header(default=None)):
    u = current_user(authorization)
    with connect() as c:
        rows = c.execute("""SELECT a.id,a.category,a.message,a.lat,a.lon,a.status,a.created_at,u.name,u.email
                            FROM alerts a JOIN users u ON a.user_id=u.id
                            WHERE a.user_id=? ORDER BY a.id DESC""", (u["id"],)).fetchall()
    return [dict(r) for r in rows]

@app.get("/api/admin/alerts")
def admin_alerts(authorization: str | None = Header(default=None)):
    # Demo monitor: displays all alerts to any signed-in account.
    # Add real admin roles/authorization before deploying.
    current_user(authorization)
    with connect() as c:
        rows = c.execute("""SELECT a.id,a.category,a.message,a.lat,a.lon,a.status,a.created_at,u.name,u.email
                            FROM alerts a JOIN users u ON a.user_id=u.id ORDER BY a.id DESC LIMIT 200""").fetchall()
    return [dict(r) for r in rows]

@app.patch("/api/alerts/{alert_id}")
def update_alert(alert_id: int, data: StatusIn, authorization: str | None = Header(default=None)):
    current_user(authorization)
    if data.status not in ["Active", "Assigned", "Resolved", "Cancelled"]:
        raise HTTPException(400, "Invalid status.")
    with connect() as c:
        cur = c.execute("UPDATE alerts SET status=? WHERE id=?", (data.status, alert_id))
    if not cur.rowcount:
        raise HTTPException(404, "Alert not found.")
    return {"message": "Status updated."}
