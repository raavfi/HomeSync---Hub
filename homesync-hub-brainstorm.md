# HomeSync Hub - Dashboard Modular IoT Platform

## Overview
Platform dashboard modular untuk koneksi sensor multiple ESP32. Simple, mudah di-audit, local control.

## Architecture Components

### 1. Platform Server
- Backend API terima data sensor
- Kirim command ke ESP32
- WebSocket/MQTT untuk real-time

### 2. Database
- Simpan config device
- History data sensor
- User settings

### 3. Dashboard Web (Frontend)
- UI modular, drag-drop widget
- Vanilla HTML/CSS/JS (no React requirement)
- Real-time update via WebSocket
- Support multi-device

### 4. ESP32 Client Library
- Kode standar untuk ESP32
- Connect ke platform via HTTP/MQTT
- Report sensor data, receive commands

## Workflow

### Data Flow:
ESP32 → HTTP/MQTT → Platform Server → Database + WebSocket Broadcast → Dashboard Update

### Command Flow:
Dashboard → User Action → Platform Server → Send Command → ESP32 Execute

### Device Setup:
1. ESP32 boot → register to platform (send unique ID + available sensors)
2. Platform save device profile
3. User open dashboard → select device → choose sensors to display
4. Dashboard auto-generate widgets

## Technology Stack

### Backend Options:
- Node.js/Express atau Python/FastAPI
- MQTT broker (Mosquitto) atau direct WebSocket
- SQLite/PostgreSQL untuk config + history
- Redis optional untuk real-time cache

### Frontend Stack (Simple):
- Vanilla HTML/CSS/JavaScript
- Lightweight drag-drop library (SortableJS/GridStack)
- Chart.js untuk sensor charts
- WebSocket client untuk real-time updates

### ESP32:
- Arduino/PlatformIO
- WiFi + HTTP client atau MQTT client
- JSON format untuk data

## Key Features
- Device registry (ESP32 auto-register first connection)
- Widget system (temperature sensor, humidity, relay switch, chart)
- Dashboard layout save per user
- Automation rules (if temp > 30 then relay ON)
- Multi-device support (1 dashboard, multiple ESP32)

## Benefits vs Blynk
- Full code control, easy audit
- No cloud dependency, can run locally
- Custom widgets sesuai kebutuhan
- Free unlimited devices

## Frontend Development Plan
1. Design in Figma first
2. Convert to vanilla HTML/CSS/JS
3. Basic structure:
   ```
   frontend/
   ├── index.html
   ├── css/style.css
   ├── js/dashboard.js
   ├── js/widgets.js
   └── data/mock-devices.json
   ```

## Next Steps
1. Design dashboard layout in Figma
2. Share Figma file/screenshot
3. Code HTML/CSS based on design
4. Add JavaScript for drag-drop functionality
5. Connect to mock API for testing
6. Later integrate with backend

## File Structure for Frontend (Simple)
```
frontend/
├── index.html
├── css/
│   ├── style.css
│   └── dashboard.css
├── js/
│   ├── main.js
│   ├── dashboard.js
│   └── widgets.js
├── assets/
│   ├── images/
│   └── icons/
└── data/
    └── mock-devices.json
```

## Widget Types to Design
1. Sensor card (temperature/humidity)
2. Toggle button (relay control)
3. Chart placeholder
4. Status indicator
5. Device status panel

## Modal/Popup Needed
1. Add device modal
2. Widget settings
3. Automation rule editor

---
Created: 2026-10-21
Purpose: Reference for HomeSync Hub project development