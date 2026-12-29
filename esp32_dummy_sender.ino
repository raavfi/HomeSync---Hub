/*
  HomeSync Hub - ESP32 dummy telemetry sender
  Board: ESP32 Dev Module (Arduino/PlatformIO ESP32 core)
  Tes: kirim suhu dummy ke FastAPI, baca perintah aksi dari respons JSON.

  SETUP:
  1) Ganti WIFI_SSID, WIFI_PASS, SERVER_URL (pakai IP lokal laptop, bukan 127.0.0.1).
  2) Jalankan backend: uvicorn main:app --reload --host 0.0.0.0 --port 8000
  3) Upload sketch, buka Serial Monitor 115200.
*/

#include <WiFi.h>
#include <HTTPClient.h>

const char* WIFI_SSID = "NAMA_WIFI_KAMU";
const char* WIFI_PASS = "PASSWORD_WIFI_KAMU";

// Ganti dengan IP lokal laptop yang menjalankan FastAPI, contoh:
// const char* SERVER_URL = "http://192.168.1.10:8000/telemetry";
const char* SERVER_URL = "http://IP_LAPTOP:8000/telemetry";

const char* DEVICE_NAME = "esp32_kamar";
const unsigned long INTERVAL_MS = 3000;

unsigned long lastSend = 0;

float randomTemperature() {
  // dummy 25.0 - 33.0 C
  return 25.0f + (random(0, 81) / 10.0f); // 0..8.0 step 0.1
}

void connectWifi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("Connecting WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();
  Serial.print("WiFi connected. IP ESP32: ");
  Serial.println(WiFi.localIP());
}

void sendTelemetry() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi putus, reconnect...");
    connectWifi();
    return;
  }

  float temperature = randomTemperature();
  String payload = "{\"device_name\":\"" + String(DEVICE_NAME) + "\",\"temperature\":" + String(temperature, 2) + "}";

  HTTPClient http;
  http.begin(SERVER_URL);
  http.addHeader("Content-Type", "application/json");

  Serial.println("----");
  Serial.print("POST ");
  Serial.println(SERVER_URL);
  Serial.print("Payload: ");
  Serial.println(payload);

  int code = http.POST(payload);
  String body = http.getString();

  Serial.print("HTTP code: ");
  Serial.println(code);
  Serial.print("Response: ");
  Serial.println(body);

  // Parsing sederhana tanpa library JSON (cukup untuk baca field penting)
  if (code > 0) {
    auto extract = [&](const String& key) -> String {
      String needle = "\"" + key + "\":";
      int i = body.indexOf(needle);
      if (i < 0) return "";
      i += needle.length();
      while (i < (int)body.length() && body[i] == ' ') i++;
      if (i < (int)body.length() && body[i] == '"') {
        int j = body.indexOf('"', i + 1);
        if (j < 0) return "";
        return body.substring(i + 1, j);
      }
      int j = i;
      while (j < (int)body.length() && body[j] != ',' && body[j] != '}' && body[j] != '\n') j++;
      return body.substring(i, j);
    };

    String aksi = extract("aksi");
    String threshold = extract("threshold");
    String mode = extract("mode");
    String status = extract("status");

    Serial.print("aksi="); Serial.println(aksi);
    Serial.print("threshold="); Serial.println(threshold);
    Serial.print("mode="); Serial.println(mode);
    Serial.print("status="); Serial.println(status);

    // Contoh kontrol relay/kipas:
    // if (aksi == "NYALAKAN_KIPAS") digitalWrite(RELAY_PIN, HIGH);
    // else if (aksi == "MATIKAN_KIPAS") digitalWrite(RELAY_PIN, LOW);
    // Mode Manual / Inactive => jangan ubah relay otomatis.
  } else {
    Serial.println("Gagal kirim telemetry. Cek IP laptop/firewall/Wi-Fi.");
  }

  http.end();
}

void setup() {
  Serial.begin(115200);
  delay(1000);
  randomSeed(esp_random());
  Serial.println("HomeSync ESP32 dummy sender start");
  connectWifi();
}

void loop() {
  unsigned long now = millis();
  if (now - lastSend >= INTERVAL_MS) {
    lastSend = now;
    sendTelemetry();
  }
}