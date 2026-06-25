from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="TerraPulse API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db_connection():
    conn = psycopg2.connect(
        os.getenv("DATABASE_URL", "postgresql://postgres:postgrespassword@localhost:5432/terrapulse")
    )
    return conn

@app.get("/")
def read_root():
    return {"message": "Welcome to TerraPulse API"}

@app.get("/api/areas")
def get_areas():
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        cur.execute("SELECT id, region_code, name, ndvi_value FROM GeospatialAreas;")
        areas = cur.fetchall()
        cur.close()
        conn.close()
        return areas
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/alerts")
def get_alerts():
    try:
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        cur.execute('''
            SELECT a.id, a.severity, a.message, a.created_at, g.region_code 
            FROM AlertLogs a
            JOIN GeospatialAreas g ON a.area_id = g.id
            ORDER BY a.created_at DESC;
        ''')
        alerts = cur.fetchall()
        cur.close()
        conn.close()
        return alerts
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class ChatRequest(BaseModel):
    message: str

@app.post("/api/chat")
def chat(request: ChatRequest):
    # Simulated AI response
    user_message = request.message.lower()
    if "ndvi" in user_message:
        reply = "The current average NDVI across monitored regions is stable. MT-03 requires attention."
    elif "alert" in user_message or "deforestation" in user_message:
        reply = "There is a Critical alert for RO-07 indicating rapid forest cover loss. Immediate action recommended."
    else:
        reply = "I am the TerraPulse AI. I can analyze NDVI metrics, alerts, and satellite telemetry. How can I assist?"
        
    return {"reply": reply}
