import os

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator
from supabase import Client, create_client

load_dotenv()

# Jalankan untuk akses ESP32 fisik di Wi-Fi yang sama:
# uvicorn main:app --reload --host 0.0.0.0 --port 8000
# Lalu pakai IP lokal laptop, contoh: http://192.168.1.10:8000/telemetry

SUPABASE_URL = (os.getenv("SUPABASE_URL") or "").strip()
SUPABASE_KEY = (os.getenv("SUPABASE_KEY") or "").strip()
if not SUPABASE_URL or not SUPABASE_KEY:
    raise RuntimeError("SUPABASE_URL/SUPABASE_KEY kosong. Isi file .env (lihat .env.example).")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

DEFAULT_THRESHOLD = 28.0
SETTINGS_ID = 1


class SensorData(BaseModel):
    device_name: str = Field(min_length=1, max_length=100)
    temperature: float = Field(ge=-40, le=100)

    @field_validator("device_name")
    @classmethod
    def clean_name(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("device_name tidak boleh kosong")
        return v


class DeviceCreate(BaseModel):
    device_name: str = Field(min_length=1, max_length=100)
    location: str = Field(default="", max_length=120)
    mode: str = Field(default="Auto", max_length=30)
    status: str = Field(default="active", max_length=20)

    @field_validator("device_name", "location", "mode", "status")
    @classmethod
    def clean_text(cls, v: str) -> str:
        return v.strip()

    @field_validator("device_name")
    @classmethod
    def name_required(cls, v: str) -> str:
        if not v:
            raise ValueError("device_name tidak boleh kosong")
        return v


class DevicePatch(BaseModel):
    device_name: str | None = Field(default=None, min_length=1, max_length=100)
    location: str | None = Field(default=None, max_length=120)
    mode: str | None = Field(default=None, max_length=30)
    status: str | None = Field(default=None, max_length=20)

    @field_validator("device_name", "location", "mode", "status")
    @classmethod
    def clean_optional(cls, v: str | None) -> str | None:
        return v.strip() if isinstance(v, str) else v

    @field_validator("device_name")
    @classmethod
    def name_not_blank(cls, v: str | None) -> str | None:
        if v is not None and not v:
            raise ValueError("device_name tidak boleh kosong")
        return v


class SettingsPayload(BaseModel):
    threshold: float = Field(ge=-40, le=100)


def db_error(prefix: str, err: Exception) -> HTTPException:
    msg = str(err)
    low = msg.lower()
    if "duplicate key" in low or "unique" in low:
        return HTTPException(status_code=409, detail="Device name sudah ada")
    if "relation" in low and "does not exist" in low:
        return HTTPException(status_code=500, detail=f"{prefix}: tabel belum ada di Supabase. Jalankan supabase_schema.sql")
    return HTTPException(status_code=500, detail=f"{prefix}: {msg}")


def db_ping() -> dict:
    try:
        supabase.table("app_settings").select("id").limit(1).execute()
        return {"ok": True}
    except Exception as e:
        return {"ok": False, "error": str(e)}


def get_threshold_value() -> float:
    try:
        res = (
            supabase.table("app_settings")
            .select("threshold")
            .eq("id", SETTINGS_ID)
            .limit(1)
            .execute()
        )
        rows = res.data or []
        if rows and rows[0].get("threshold") is not None:
            return float(rows[0]["threshold"])
    except Exception:
        pass
    return DEFAULT_THRESHOLD


def get_device_by_name(device_name: str) -> dict | None:
    try:
        res = (
            supabase.table("devices")
            .select("device_name,mode,status")
            .eq("device_name", device_name)
            .limit(1)
            .execute()
        )
        rows = res.data or []
        return rows[0] if rows else None
    except Exception:
        # Jika tabel devices belum ada/error, jangan blokir telemetry.
        return None


def compute_action(status: str, mode: str, temperature: float, threshold: float) -> str:
    status_norm = (status or "").strip().lower()
    mode_norm = (mode or "").strip().lower()
    if status_norm and status_norm not in ("active", "online", "aktif"):
        return "Kipas MATI (Inactive)"
    if mode_norm == "manual":
        return "Mode Manual (Abaikan Threshold)"
    # Standby / Auto / default: kontrol threshold
    return "NYALAKAN_KIPAS" if float(temperature) > float(threshold) else "MATIKAN_KIPAS"


@app.get("/")
def cek_server():
    db = db_ping()
    return {
        "status": "HomeSync Hub Backend aktif",
        "db_connected": db["ok"],
        "db_error": db.get("error"),
        "hint_esp32": "Agar ESP32 bisa akses, jalankan: uvicorn main:app --reload --host 0.0.0.0 --port 8000 lalu pakai IP lokal laptop.",
    }


@app.post("/telemetry")
def terima_data(data: SensorData):
    threshold = get_threshold_value()
    device = get_device_by_name(data.device_name)
    status = (device or {}).get("status") or "active"
    mode = (device or {}).get("mode") or "Standby"
    aksi = compute_action(status, mode, data.temperature, threshold)

    row = {
        "device_name": data.device_name,
        "temperature": data.temperature,
        "action": aksi,
    }
    try:
        supabase.table("telemetry_logs").insert(row).execute()
    except Exception as e:
        # fallback bila kolom action belum ada di tabel lama
        msg = str(e).lower()
        if "action" in msg and ("column" in msg or "schema" in msg or "does not exist" in msg):
            try:
                supabase.table("telemetry_logs").insert({
                    "device_name": data.device_name,
                    "temperature": data.temperature,
                }).execute()
            except Exception as e2:
                raise db_error("Gagal simpan telemetry", e2)
        else:
            raise db_error("Gagal simpan telemetry", e)

    return {
        "pesan": "Data diterima & disimpan ke Supabase",
        "device_name": data.device_name,
        "alat": data.device_name,
        "temperature": data.temperature,
        "suhu": data.temperature,
        "threshold": threshold,
        "mode": mode,
        "status": status,
        "aksi": aksi,
        "device_registered": device is not None,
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
    try:
        res = supabase.table("telemetry_logs").select("*").limit(20).execute()
        data = res.data or []
        return {"jumlah": len(data), "data": data}
    except Exception as e:
        raise db_error("Gagal ambil telemetry", e)


@app.get("/devices")
def list_devices():
    try:
        res = supabase.table("devices").select("*").order("created_at", desc=False).execute()
        return {"jumlah": len(res.data or []), "data": res.data or []}
    except Exception as e:
        raise db_error("Gagal ambil devices", e)


@app.post("/devices", status_code=201)
def create_device(payload: DeviceCreate):
    body = {
        "device_name": payload.device_name,
        "location": payload.location,
        "mode": payload.mode or "Auto",
        "status": payload.status or "active",
    }
    try:
        res = supabase.table("devices").insert(body).execute()
        rows = res.data or []
        return {"pesan": "Device ditambahkan", "data": rows[0] if rows else body}
    except Exception as e:
        raise db_error("Gagal tambah device", e)


@app.patch("/devices/{device_id}")
def update_device(device_id: str, payload: DevicePatch):
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="Tidak ada field yang diubah")
    try:
        res = supabase.table("devices").update(updates).eq("id", device_id).execute()
        rows = res.data or []
        if not rows:
            # supabase-py may return empty on no-match depending on config; verify
            chk = supabase.table("devices").select("id").eq("id", device_id).limit(1).execute()
            if not (chk.data or []):
                raise HTTPException(status_code=404, detail="Device tidak ditemukan")
            return {"pesan": "Device diperbarui", "data": updates}
        return {"pesan": "Device diperbarui", "data": rows[0]}
    except HTTPException:
        raise
    except Exception as e:
        raise db_error("Gagal update device", e)


@app.delete("/devices/{device_id}")
def delete_device(device_id: str):
    try:
        chk = supabase.table("devices").select("id").eq("id", device_id).limit(1).execute()
        if not (chk.data or []):
            raise HTTPException(status_code=404, detail="Device tidak ditemukan")
        supabase.table("devices").delete().eq("id", device_id).execute()
        return {"pesan": "Device dihapus", "id": device_id}
    except HTTPException:
        raise
    except Exception as e:
        raise db_error("Gagal hapus device", e)


@app.get("/settings")
def get_settings():
    try:
        res = (
            supabase.table("app_settings")
            .select("*")
            .eq("id", SETTINGS_ID)
            .limit(1)
            .execute()
        )
        rows = res.data or []
        if rows:
            row = rows[0]
            return {"threshold": float(row.get("threshold", DEFAULT_THRESHOLD)), "data": row}
    except Exception as e:
        # fallback default when table missing/empty is safer for local setup
        msg = str(e).lower()
        if "relation" in msg and "does not exist" in msg:
            return {"threshold": DEFAULT_THRESHOLD, "data": None, "warning": "Tabel app_settings belum ada"}
        raise db_error("Gagal ambil settings", e)
    return {"threshold": DEFAULT_THRESHOLD, "data": None}


@app.put("/settings")
def put_settings(payload: SettingsPayload):
    body = {"id": SETTINGS_ID, "threshold": payload.threshold}
    try:
        # upsert by primary key id
        res = supabase.table("app_settings").upsert(body, on_conflict="id").execute()
        rows = res.data or []
        data = rows[0] if rows else body
        return {"pesan": "Settings disimpan", "threshold": float(data.get("threshold", payload.threshold)), "data": data}
    except Exception as e:
        raise db_error("Gagal simpan settings", e)