import os

from dotenv import load_dotenv
from fastapi import FastAPI
from pydantic import BaseModel
from supabase import create_client, Client

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

app = FastAPI()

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