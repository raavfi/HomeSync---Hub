<div align="center">

# HomeSync Dashboard Hub

**Smart home telemetry hub untuk monitoring suhu, kontrol kipas otomatis, dan manajemen device IoT secara real-time.**

`FastAPI` · `Supabase` · `ESP32` · `Tailwind CSS` · `Chart.js`

</div>

---

## Tentang Proyek

**HomeSync Dashboard Hub** adalah dashboard IoT ringan untuk memantau data suhu dari perangkat seperti ESP32, menyimpan telemetry ke Supabase, lalu menentukan aksi kipas secara otomatis berdasarkan threshold, mode, dan status device.

Proyek ini dirancang sebagai *framework siap uji*: bisa dijalankan dengan simulator Python untuk demo cepat, atau dihubungkan ke ESP32 fisik lewat jaringan Wi-Fi lokal.

## Highlights

- **Real-time telemetry** — dashboard menampilkan suhu terbaru, grafik live, dan log sensor.
- **Decision engine sederhana** — backend menghitung aksi (`NYALAKAN_KIPAS` / `MATIKAN_KIPAS` / mode manual / device inactive) dari data device + threshold aktif.
- **Device management** — tambah, ubah, hapus, dan atur mode/status device dari UI.
- **Settings tersimpan** — threshold suhu aktif disimpan di Supabase (`app_settings`).
- **ESP32-ready** — endpoint JSON mudah dibaca mikrokontroler; tersedia contoh sketch `.ino`.
- **UI modern** — landing page + dashboard multi-halaman dengan gaya visual Quantix-style dark.

## Cara Kerja

```text
ESP32 / Simulator
      │  POST /telemetry { device_name, temperature }
      ▼
FastAPI (main.py)
      │  cek device + threshold
      │  hitung aksi kipas
      ▼
Supabase (PostgreSQL)
      ├── devices
      ├── app_settings
      └── telemetry_logs
      ▼
Dashboard Web
  Overview / Devices / Logs / Settings
```

## Halaman

| Halaman | Fungsi |
|---|---|
| `landing.html` | Pengenalan produk dan pintu masuk ke dashboard |
| `index.html` | Overview live suhu, chart, status API, dan log terbaru |
| `devices.html` | CRUD device, mode (`Standby`/`Manual`), status (`active`/offline) |
| `logs.html` | Riwayat telemetry, filter, export CSV |
| `settings.html` | Threshold suhu, endpoint API, interval polling |

## API Ringkas

| Method | Endpoint | Kegunaan |
|---|---|---|
| `GET` | `/` | Health + status koneksi DB |
| `POST` | `/telemetry` | Terima suhu, simpan log, kembalikan `aksi` |
| `GET` | `/telemetry` | Ambil 20 log terbaru |
| `GET/POST/PATCH/DELETE` | `/devices` | Manajemen device |
| `GET/PUT` | `/settings` | Ambil/simpan threshold aktif |

Contoh respons telemetry:

```json
{
  "device_name": "esp32_kamar",
  "temperature": 29.4,
  "threshold": 28.0,
  "mode": "Standby",
  "status": "active",
  "aksi": "NYALAKAN_KIPAS"
}
```

## Tech Stack

| Layer | Teknologi |
|---|---|
| Backend | FastAPI, Pydantic, python-dotenv |
| Database | Supabase (PostgreSQL) |
| Frontend | HTML, Tailwind CSS (CDN), Chart.js, Lucide |
| IoT / Testing | ESP32 Arduino sketch, Python simulator |

## Struktur Proyek

```text
.
├── main.py                  # FastAPI backend
├── simulator.py             # Dummy telemetry sender (Python)
├── esp32_dummy_sender.ino   # Dummy telemetry sender (ESP32)
├── supabase_schema.sql      # Schema + RLS policy
├── landing.html
├── index.html
├── devices.html
├── logs.html
├── settings.html
└── assets/
    ├── css/style.css
    └── js/
        ├── dashboard.js
        ├── devices.js
        ├── logs.js
        ├── settings.js
        └── spotlight.js
```

## Menjalankan Cepat

```bash
# 1) siapkan env
cp .env.example .env

# 2) jalankan schema di Supabase SQL Editor
#    supabase_schema.sql

# 3) jalankan backend
uvicorn main:app --reload

# untuk ESP32 fisik (satu Wi-Fi)
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Buka `landing.html` / `index.html` dengan Live Server.

## Status

Project ini cocok untuk demo IoT monitoring, tugas/prototype smart home, dan dasar integrasi ESP32 ke dashboard web.

---

<div align="center">
<sub>Built for practical IoT telemetry, not just mockup UI.</sub>
</div>