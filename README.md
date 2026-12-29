# HomeSync Dashboard Hub

Dashboard monitoring suhu dan manajemen perangkat IoT berbasis **FastAPI**, **Supabase (PostgreSQL)**, dan frontend statis (**HTML / Tailwind CSS / Chart.js / Lucide**). Mendukung pengujian lewat simulator Python maupun ESP32 fisik.

## Fitur Utama

* **Live Telemetry Dashboard (`index.html`)** — grafik suhu real-time, kartu metrik, dan tabel log terbaru dari Supabase.
* **Device Management (`devices.html`)** — CRUD perangkat (`Add / Edit / Delete`) dengan pengaturan `Mode` (`Standby` / `Manual`) dan `Status` (`active` / non-active).
* **Telemetry Logs (`logs.html`)** — riwayat log terbaru lengkap dengan filter dan export CSV.
* **System Settings (`settings.html`)** — simpan threshold suhu ke backend/Supabase serta atur endpoint API dan polling interval di browser.
* **Landing Page (`landing.html`)** — halaman pengenalan produk dengan navigasi langsung ke dashboard.
* **Kontrol Aksi Otomatis** — backend menentukan `aksi` kipas berdasarkan status device, mode, dan threshold aktif:
  * `status != active` → `Kipas MATI (Inactive)`
  * `mode == Manual` → `Mode Manual (Abaikan Threshold)`
  * `mode == Standby` → bandingkan suhu dengan threshold (`NYALAKAN_KIPAS` / `MATIKAN_KIPAS`)

## Struktur File

```text
HomeSync Dashboard Hub/
├── main.py                  # Backend FastAPI (telemetry, devices, settings)
├── simulator.py             # Simulator pengirim telemetry dummy (Python)
├── esp32_dummy_sender.ino   # Contoh pengirim telemetry dummy untuk ESP32 fisik
├── supabase_schema.sql      # Skema tabel, RLS policy, dan GRANT Supabase
├── .env.example             # Template environment variable
├── landing.html             # Landing page
├── index.html               # Overview dashboard
├── devices.html             # Manajemen device (CRUD)
├── logs.html                # Riwayat telemetry & export CSV
├── settings.html            # Pengaturan threshold, endpoint, & interval
└── assets/
    ├── css/style.css
    └── js/
        ├── dashboard.js
        ├── devices.js
        ├── logs.js
        ├── settings.js
        └── spotlight.js
```

## Persiapan & Instalasi

### 1. Environment Variable
Salin `.env.example` menjadi `.env`, lalu isi kredensial Supabase:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-key
```

> Jangan commit file `.env` ke repository.

### 2. Setup Database Supabase
Buka **Supabase SQL Editor**, paste seluruh isi `supabase_schema.sql`, lalu klik **Run**. Skema ini membuat/menyiapkan:
* `devices` — daftar perangkat beserta `mode` dan `status`
* `app_settings` — threshold suhu aktif (seed default `id = 1`, `28.0°C`)
* `telemetry_logs` — log suhu dan kolom `action`
* RLS policy dan `GRANT` untuk role `anon`, `authenticated`, dan `service_role`

### 3. Menjalankan Backend

**Mode lokal (hanya laptop):**
```bash
uvicorn main:app --reload
```

**Mode jaringan lokal / ESP32 fisik:**
```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

> Jika port `8000` sedang terpakai, gunakan port lain (misal `--port 8001`) lalu sesuaikan **API Endpoint** di halaman `settings.html`.

### 4. Menjalankan Frontend
Buka `landing.html` atau `index.html` menggunakan **Live Server** (tanpa perlu build tool).

## Endpoint API

| Method | Endpoint | Fungsi |
| :--- | :--- | :--- |
| `GET` | `/` | Cek status server dan koneksi database |
| `GET` | `/telemetry` | Ambil maksimal 20 log telemetry terbaru |
| `POST` | `/telemetry` | Kirim data suhu (`device_name`, `temperature`) dan terima respons `aksi` |
| `GET` | `/devices` | Ambil daftar semua device |
| `POST` | `/devices` | Tambah device baru (`409` jika nama duplikat) |
| `PATCH` | `/devices/{device_id}` | Edit data device (nama, lokasi, mode, status) |
| `DELETE` | `/devices/{device_id}` | Hapus device |
| `GET` | `/settings` | Ambil threshold suhu aktif (default `28.0`) |
| `PUT` | `/settings` | Perbarui threshold suhu aktif di Supabase |

Contoh payload `POST /telemetry`:
```json
{
  "device_name": "esp32_kamar",
  "temperature": 29.4
}
```

## Uji Coba Pengirim Data

* **Simulator Python:** jalankan `python simulator.py` (mengirim suhu acak tiap 3 detik ke endpoint backend).
* **ESP32 Fisik:** buka `esp32_dummy_sender.ino` di Arduino IDE / PlatformIO, isi Wi-Fi `SSID`, `PASSWORD`, dan ganti URL target ke `http://<IP_LAPTOP>:<PORT>/telemetry` (cek IP lokal laptop via `ipconfig`). Pantau respons JSON di Serial Monitor `115200` baud.