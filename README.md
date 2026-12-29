# HomeSync Dashboard Hub

Dashboard IoT smart-home untuk memantau suhu secara real-time, mengelola perangkat ESP32, menyimpan riwayat telemetry, dan menghasilkan aksi kendali kipas otomatis.

**FastAPI** · **Supabase** · **ESP32** · **Tailwind CSS** · **Chart.js**

---

## Gambaran Proyek

HomeSync Hub menghubungkan sensor suhu ESP32 atau simulator Python dengan backend FastAPI. Setiap pembacaan dikirim ke endpoint `/telemetry`, diproses berdasarkan status dan mode device serta ambang suhu aktif, lalu disimpan ke Supabase sebagai riwayat.

| Tampilan | Fungsi |
|---|---|
| [Landing](landing.html) | Pengenalan fitur dan pintu masuk dashboard |
| [Dashboard](index.html) | Pembacaan suhu live, grafik, status API, dan log terbaru |
| [Perangkat](devices.html) | Tambah, ubah, hapus, mode, lokasi, dan status device |
| [Log](logs.html) | Filter telemetry berdasarkan device atau aksi, serta ekspor CSV |
| [Pengaturan](settings.html) | Ambang suhu, endpoint API, interval refresh, dan preferensi lokal |

## Pratinjau

Desain dashboard tersedia di folder [`docs/design`](docs/design):

- [Dashboard](docs/design/Dashboard.jpeg)
- [Landing Page](docs/design/Landing%20Page.jpeg)
- [Showcase Design](docs/design/Showcase%20Design.jpeg)

## Fitur Utama

- Monitoring suhu live dengan refresh otomatis.
- Grafik riwayat telemetry menggunakan Chart.js.
- Log perangkat dengan pencarian, filter aksi, dan ekspor CSV.
- CRUD device beserta lokasi, mode, dan status.
- Kendali kipas berbasis ambang suhu global.
- Dukungan untuk ESP32 fisik maupun simulator Python.
- Tampilan responsif dengan gaya dark mode minimalis.

## Cara Kerja

```text
ESP32 atau Simulator
        |
        | POST /telemetry
        v
+-------------------+
| FastAPI Backend   |
| main.py           |
+-------------------+
        |
        +--> Ambil ambang suhu dari app_settings
        +--> Cek mode dan status device
        +--> Tentukan aksi kipas
        |
        v
+-------------------+
| Supabase          |
| devices           |
| app_settings      |
| telemetry_logs    |
+-------------------+
        |
        v
Dashboard HTML + JavaScript
```

### Logika Kendali

| Kondisi | Aksi |
|---|---|
| Suhu lebih tinggi dari threshold dan mode bukan Manual | `NYALAKAN_KIPAS` |
| Suhu sama atau lebih rendah dari threshold dan mode bukan Manual | `MATIKAN_KIPAS` |
| Mode device `Manual` | `Mode Manual (Abaikan Threshold)` |
| Status device bukan active/online/aktif | `Kipas MATI (Inactive)` |

Jika device belum terdaftar, backend menggunakan status `active` dan mode `Standby`.

---

## Persyaratan

- Python 3.10 atau lebih baru
- Akun dan proyek Supabase
- Browser modern
- ESP32 Dev Module (opsional)
- Arduino IDE atau PlatformIO (opsional, untuk perangkat fisik)

## Instalasi dan Menjalankan

### 1. Buat konfigurasi lingkungan

```bash
cp .env.example .env
```

Isi `.env`:

```env
SUPABASE_URL=https://PROJECT-ID.supabase.co
SUPABASE_KEY=your-supabase-key
```

Gunakan kunci dengan hak akses yang sesuai. Untuk backend lokal/prototipe, pilih key berdasarkan pengaturan RLS dan keamanan proyek Supabase.

### 2. Buat tabel Supabase

Buka **Supabase SQL Editor**, lalu jalankan seluruh isi [`supabase_schema.sql`](supabase_schema.sql). Skema membuat atau melengkapi:

- `devices`
- `app_settings`
- `telemetry_logs`
- Index dan Row Level Security policy

### 3. Pasang dependensi backend

```bash
python -m venv .venv
source .venv/bin/activate
pip install fastapi "uvicorn[standard]" supabase python-dotenv httpx
```

Di Windows PowerShell:

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install fastapi "uvicorn[standard]" supabase python-dotenv httpx
```

### 4. Jalankan backend

Untuk penggunaan lokal:

```bash
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Untuk mengakses dari ESP32 pada jaringan Wi-Fi yang sama:

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Catatan: gunakan alamat IP lokal laptop, bukan `127.0.0.1`, pada ESP32.

### 5. Buka dashboard

Paling mudah menggunakan Live Server atau server statis:

```bash
python -m http.server 5500
```

Kemudian buka:

- `http://127.0.0.1:5500/landing.html`
- `http://127.0.0.1:5500/index.html`

Dokumentasi API FastAPI dapat dibuka di `http://127.0.0.1:8000/docs`.

## Menguji dengan Simulator

Pastikan backend sudah aktif, lalu jalankan:

```bash
python simulator.py
```

Simulator mengirim suhu acak `25.0–33.0 °C` setiap 3 detik ke:

```text
http://127.0.0.1:8000/telemetry
```

Atur `DEVICE_NAME` di [`simulator.py`](simulator.py) bila ingin menggunakan nama device lain.

## Menggunakan ESP32

1. Buka [`esp32_dummy_sender.ino`](esp32_dummy_sender.ino).
2. Isi `WIFI_SSID`, `WIFI_PASS`, dan `SERVER_URL`.
3. Pastikan `SERVER_URL` memakai IP laptop dan port `8000`.
4. Sesuaikan `DEVICE_NAME` agar cocok dengan data di tabel `devices`.
5. Upload ke ESP32 dan pantau respons pada Serial Monitor (`115200 baud`).

Contoh endpoint:

```text
http://192.168.1.10:8000/telemetry
```

Sketch membaca aksi `aksi`, `threshold`, `mode`, dan `status` dari respons JSON. Contoh relay dapat diimplementasikan pada bagian komentar kode.

---

## API

| Method | Endpoint | Deskripsi |
|---|---|---|
| `GET` | `/` | Status backend dan koneksi Supabase |
| `POST` | `/telemetry` | Terima pembacaan, proses aksi, simpan log |
| `GET` | `/telemetry` | Ambil maksimum 20 log terbaru |
| `GET` | `/devices` | Daftar seluruh device |
| `POST` | `/devices` | Tambah device |
| `PATCH` | `/devices/{device_id}` | Perbarui data device |
| `DELETE` | `/devices/{device_id}` | Hapus device |
| `GET` | `/settings` | Ambil threshold aktif |
| `PUT` | `/settings` | Simpan threshold aktif |

### Contoh Payload Telemetry

```json
{
  "device_name": "esp32_kamar",
  "temperature": 29.4
}
```

### Contoh Respons Telemetry

```json
{
  "pesan": "Data diterima & disimpan ke Supabase",
  "device_name": "esp32_kamar",
  "temperature": 29.4,
  "threshold": 28.0,
  "mode": "Standby",
  "status": "active",
  "aksi": "NYALAKAN_KIPAS",
  "device_registered": true
}
```

## Struktur Direktori

```text
.
├── main.py                    # Backend FastAPI
├── simulator.py               # Pengirim telemetry dummy
├── esp32_dummy_sender.ino     # Contoh integrasi ESP32
├── supabase_schema.sql        # Skema dan policy Supabase
├── .env.example               # Template konfigurasi
├── landing.html               # Halaman landing
├── index.html                 # Dashboard utama
├── devices.html               # Manajemen device
├── logs.html                  # Riwayat telemetry
├── settings.html              # Pengaturan
├── assets/
│   ├── css/style.css
│   └── js/
│       ├── dashboard.js
│       ├── devices.js
│       ├── logs.js
│       ├── settings.js
│       └── spotlight.js
└── docs/design/               # Referensi desain
```

## Troubleshooting

**Backend gagal menyala: `SUPABASE_URL/SUPABASE_KEY kosong`**

Pastikan file `.env` sudah dibuat dari `.env.example` dan variabel telah diisi.

**Backend menyatakan tabel belum ada**

Jalankan [`supabase_schema.sql`](supabase_schema.sql) pada SQL Editor Supabase.

**Dashboard menampilkan Offline**

- Pastikan backend Uvicorn aktif.
- Pastikan endpoint pada halaman Pengaturan sesuai dengan alamat backend.
- Gunakan `http://127.0.0.1:8000/telemetry` untuk browser pada komputer yang sama.
- Periksa CORS atau firewall bila dashboard dan backend dijalankan pada alamat berbeda.

**ESP32 tidak dapat terhubung**

- ESP32 dan laptop harus berada pada Wi-Fi yang sama.
- Gunakan IP laptop dari jaringan LAN, bukan `127.0.0.1`.
- Pastikan firewall mengizinkan koneksi port `8000`.

## Catatan Keamanan

Proyek ini dapat digunakan sebagai prototipe atau demo lokal. Untuk deployment publik:

- Jangan membagikan service-role key atau menempatkannya di frontend.
- Gunakan key yang paling terbatas sesuai kebutuhan backend.
- Tinjau dan sesuaikan policy RLS pada `supabase_schema.sql`.
- Tambahkan autentikasi, validasi data, dan pembatasan akses API.
- Gunakan HTTPS untuk jaringan atau deployment produksi.

---

HomeSync Dashboard Hub dibuat sebagai dasar implementasi monitoring dan otomasi smart-home berbasis ESP32 yang rapi, ringan, dan mudah dikembangkan.
