from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()

class Sensordata(BaseModel):
    device_name: str
    temperature: float

@app.get("/")
def cek_server():
    return {"status": "Homesync Hub Backend aktif!"}

@app.post("/telemetry")
def terima_data(data: Sensordata):
    if data.temperature > 28.0:
        perintah = "NYALAKAN_KIPAS"
    else:
        perintah = "MATIKAN_KIPAS"
    return{
        "pesan":"Data diterima",
        "alat": data.device_name,
        "suhu": data.temperature,
        "aksi": perintah
    }