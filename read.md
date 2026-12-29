# HomeSync Dashboard Hub

Platform monitoring dan otomasi *smart home* berbasis web dengan tampilan dark-mode minimalis, telemetri suhu real-time, serta kendali kipas otomatis berbasis ESP32.

## Fitur Utama
- **Live Temperature Monitoring**: Pantau suhu ruangan (`esp32_kamar`, `esp32_ruang_tamu`) secara real-time dengan auto-refresh setiap 3 detik.
- **Automated Fan Control**: Eksekusi pemicu otomatis (`NYALAKAN_KIPAS` / `MATIKAN_KIPAS`) berdasarkan ambang batas suhu yang dikonfigurasi.
- **Telemetry & Audit Logs**: Riwayat pembacaan sensor dan aksi aktuator dalam tabel terstruktur.
- **Device & Room Management**: Pengelolaan node ESP32, pemetaan ruangan, dan status koneksi.
- **Multi-Page Responsive UI**: Mendukung tampilan desktop (sidebar) dan mobile companion untuk 6 halaman ekosistem (`Landing`, `Login`, `Overview Dashboard`, `Devices`, `Logs`, `Settings`).

## Tech Stack
- **Backend**: Python, FastAPI, Uvicorn (CORS aktif)
- **Database**: Supabase (PostgreSQL)
- **Frontend**: HTML5, Tailwind CSS (CDN), Chart.js (CDN), Lucide Icons (CDN), Google Fonts (`Plus Jakarta Sans`)
- **Hardware**: ESP32

## Struktur Folder
```text
homesync/
├── DESIGN.md
├── README.md
├── index.html          # Landing page
├── login.html          # Auth / Login
├── dashboard.html      # Overview Dashboard
├── devices.html        # Device Management
├── logs.html           # Telemetry & Audit Logs
├── settings.html       # Settings & Automation Rules
├── backend/
│   └── main.py         # FastAPI server
└── docs/
    └── design/
        ├── Dashboard.jpeg
        └── Showcase Design.jpeg