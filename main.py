import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from supabase import create_client, Client

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class SensorData(BaseModel):
    device_name: str
    temperature: float

@app.get("/")
def cek_server():
    return {"status": "HomeSync Hub Backend aktif & tersambung ke Supabase!"}

@app.post("/telemetry")
def terima_data(data: SensorData):
    if data.temperature > 28.0:
        perintah = "NYALAKAN_KIPAS"
    else:
        perintah = "MATIKAN_KIPAS"

    supabase.table("telemetry_logs").insert({
        "device_name": data.device_name,
        "temperature": data.temperature
    }).execute()

    return {
        "pesan": "Data diterima & disimpan ke Supabase",
        "alat": data.device_name,
        "suhu": data.temperature,
        "aksi": perintah
    }


@app.get("/telemetry")
def ambil_telemetry():
    # ponytail: urut created_at desc; fallback id desc; fallback tanpa order. Upgrade bila skema pasti.
    for col in ("created_at", "id"):
        try:
            res = (
                supabase.table("telemetry_logs")
                .select("*")
                .order(col, desc=True)
                .limit(20)
                .execute()
            )
            data = res.data or []
            return {"jumlah": len(data), "data": data}
        except Exception:
            continue
    res = supabase.table("telemetry_logs").select("*").limit(20).execute()
    data = res.data or []
    return {"jumlah": len(data), "data": data}