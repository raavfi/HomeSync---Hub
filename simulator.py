import random
import time
import httpx

URL = "http://127.0.0.1:8000/telemetry"
DEVICE_NAME = "esp32_kamar"

print("Simulator HomeSync Hub mulai jalan... (Tekan Ctrl+C untuk berhenti)")

while True:
    # Bikin angka suhu acak antara 25.0°C sampai 33.0°C
    suhu = round(random.uniform(25.0, 33.0), 1)
    payload = {
        "device_name": DEVICE_NAME,
        "temperature": suhu
    }

    try:
        resp = httpx.post(URL, json=payload, timeout=5.0)
        if resp.status_code == 200:
            hasil = resp.json()
            print(f"[OK] Suhu: {suhu}°C | Aksi: {hasil['aksi']}")
        else:
            print(f"[GAGAL] Status {resp.status_code}: {resp.text}")
    except Exception as e:
        print(f"[ERROR] Tidak bisa terhubung ke server: {e}")

    time.sleep(3)