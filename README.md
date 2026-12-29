# HomeSync Hub

Dashboard web untuk memantau suhu dari ESP32 dan mengelola keputusan kontrol kipas berdasarkan threshold. ESP32 mengirim telemetry ke API dan menerima keputusan kembali; aktivasi relay fisik perlu disesuaikan dengan hardware yang digunakan.

[![ESP32](https://img.shields.io/badge/ESP32-IoT-E7352C?logo=espressif&logoColor=white)](https://www.espressif.com/en/products/socs/esp32)
[![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Database-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![HTML, CSS, JavaScript](https://img.shields.io/badge/Frontend-HTML%20%2F%20CSS%20%2F%20JS-E34F26?logo=html5&logoColor=white)](#tech-stack)

## Preview

### Dashboard

![Tampilan dashboard HomeSync Hub](docs/design/dashboard-preview.png)

### Landing Page

![Tampilan landing page HomeSync Hub](docs/design/landing-preview.png)

## About the Project

HomeSync Hub adalah prototipe monitoring smart-home yang ringan: pembacaan suhu dikirim ke backend, disimpan sebagai telemetry, lalu ditampilkan di dashboard. Proyek ini menyediakan cara sederhana untuk memantau beberapa node, mengatur threshold, dan meninjau riwayat serta keputusan kontrol tanpa harus membaca data sensor secara manual.

Dashboard mengelompokkan data untuk dua nama node yang saat ini ditetapkan di frontend: `esp32_kamar` dan `esp32_ruang_tamu`. Halaman Devices dapat mengelola daftar device, tetapi kartu dashboard belum dibuat dinamis.

## Key Features

- **Live temperature monitoring** — Dashboard memuat status API, suhu terbaru, grafik, dan log; interval refresh dapat diatur.
- **Threshold dan mode kontrol** — Backend menentukan aksi berdasarkan threshold global, mode device, dan status device. Mode `Manual` mengembalikan keterangan bahwa threshold diabaikan; ini bukan implementasi pengendalian relay manual.
- **Device management** — Tambah, ubah, hapus device, serta kelola lokasi, mode, dan status.
- **Telemetry logs** — Lihat, cari, dan filter log berdasarkan device/aksi, lalu ekspor ke CSV.
- **Integrasi API dua arah** — Contoh ESP32 mengirim suhu melalui `POST /telemetry` dan membaca keputusan dari respons API.
- **Simulator** — `simulator.py` mengirim suhu dummy 25–33 °C setiap 3 detik untuk pengujian tanpa perangkat fisik.

> **Catatan hardware:** `esp32_dummy_sender.ino` masih menghasilkan suhu acak. Sketch mencetak keputusan API ke Serial Monitor; contoh pemanggilan relay masih berupa komentar dan harus diimplementasikan sesuai rangkaian. Belum ada driver sensor atau relay fisik yang dikonfigurasi.

## Tech Stack

| Bagian | Teknologi |
|---|---|
| Hardware / pengujian IoT | ESP32 Dev Module, Arduino IDE atau PlatformIO; simulator Python |
| Backend | Python, FastAPI, Pydantic, Uvicorn, `python-dotenv`, `supabase-py` |
| Database | Supabase (PostgreSQL) |
| Frontend | HTML, CSS, JavaScript; Tailwind CSS, Chart.js, Lucide, dan Plus Jakarta Sans melalui CDN |

## Project Structure

```text
.
├── main.py                    # Backend FastAPI
├── simulator.py               # Pengirim telemetry dummy via Python
├── esp32_dummy_sender.ino     # Contoh pengirim telemetry ESP32
├── supabase_schema.sql        # Tabel, index, grant, dan policy Supabase
├── .env.example               # Template konfigurasi backend
├── landing.html               # Halaman pengenalan
├── index.html                 # Dashboard suhu
├── devices.html               # Manajemen perangkat
├── logs.html                  # Riwayat dan ekspor telemetry
├── settings.html              # Pengaturan threshold dan polling
├── assets/
│   ├── css/style.css
│   └── js/                    # Script dashboard, devices, logs, settings
├── docs/design/               # Referensi desain
├── design.md                  # Arah visual dan aturan desain
└── homesync-hub-brainstorm.md  # Catatan brainstorming proyek
```

## Getting Started

### 1. Siapkan Supabase dan environment

Buat proyek Supabase, salin `.env.example` menjadi `.env`, lalu isi kredensial proyek:

```env
SUPABASE_URL=https://<PROJECT_ID>.supabase.co
SUPABASE_KEY=<SUPABASE_KEY>
```

Jangan masukkan key ke frontend atau commit file `.env`.

Di Supabase SQL Editor, jalankan `supabase_schema.sql`. **Jika tabel `telemetry_logs` belum ada**, buat tabel tersebut terlebih dahulu menggunakan blok `CREATE TABLE` yang tersedia sebagai komentar di bagian atas file SQL; skrip selanjutnya menambahkan kolom/index dan policy pada tabel itu. Skrip juga mengatur policy akses luas untuk `anon`, `authenticated`, dan `service_role`; tinjau dan batasi policy sebelum deployment publik.

### 2. Pasang dependensi dan jalankan backend

Dari direktori repository:

```bash
python -m venv .venv
source .venv/bin/activate
pip install fastapi "uvicorn[standard]" supabase python-dotenv httpx
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Di Windows PowerShell, aktifkan virtual environment dengan:

```powershell
.venv\Scripts\Activate.ps1
```

`0.0.0.0` memungkinkan ESP32 di jaringan lokal mengakses backend. Dokumentasi API tersedia di `http://127.0.0.1:8000/docs`.

### 3. Jalankan dashboard

Di terminal lain, dari direktori repository:

```bash
python -m http.server 5500
```

Buka `http://127.0.0.1:5500/landing.html` atau `http://127.0.0.1:5500/index.html`. Frontend memuat beberapa library dari CDN, sehingga browser perlu akses internet untuk memuat library tersebut.

### 4. Hubungkan ESP32 (opsional)

ESP32 menggunakan Wi-Fi **2.4 GHz**. Hubungkan ESP32 dan komputer yang menjalankan backend ke jaringan lokal yang sama, lalu pada `esp32_dummy_sender.ino` isi `WIFI_SSID`, `WIFI_PASS`, serta:

```cpp
const char* SERVER_URL = "http://<IP_LAPTOP>:8000/telemetry";
```

Ganti `<IP_LAPTOP>` dengan alamat lokal komputer; jangan gunakan `127.0.0.1` dari ESP32. Sesuaikan `DEVICE_NAME`, upload sketch, dan buka Serial Monitor pada `115200 baud`.

Untuk mencoba tanpa ESP32, biarkan backend berjalan lalu jalankan:

```bash
python simulator.py
```

## API Overview

| Method | Endpoint | Kegunaan |
|---|---|---|
| `GET` | `/` | Status backend dan koneksi database |
| `POST` | `/telemetry` | Terima suhu, hitung aksi, dan simpan log |
| `GET` | `/telemetry` | Ambil hingga 20 log terbaru |
| `GET` / `POST` | `/devices` | Daftar atau tambah device |
| `PATCH` / `DELETE` | `/devices/{device_id}` | Ubah atau hapus device |
| `GET` / `PUT` | `/settings` | Baca atau simpan threshold global |

Contoh request telemetry:

```json
{
  "device_name": "esp32_kamar",
  "temperature": 29.4
}
```

Respons mencakup threshold, mode, status, dan `aksi` seperti `NYALAKAN_KIPAS` atau `MATIKAN_KIPAS`. Suhu valid berada pada rentang `-40` sampai `100` °C; nilai default threshold backend adalah `28.0` °C.

## Notes

- Threshold disimpan di Supabase (`app_settings`). Preferensi lain seperti endpoint dan interval polling disimpan di `localStorage` browser.
- Dashboard saat ini menampilkan dua kartu node dengan nama tetap: `esp32_kamar` dan `esp32_ruang_tamu`. Kartu dinamis untuk daftar device merupakan pengembangan lanjutan.
- Backend mengaktifkan CORS untuk semua origin. Sebelum deployment, batasi origin, tinjau policy RLS, dan jangan gunakan kredensial berhak tinggi yang terekspos.
- Halaman proyek: [Landing](landing.html) · [Dashboard](index.html) · [Devices](devices.html) · [Logs](logs.html) · [Settings](settings.html).
