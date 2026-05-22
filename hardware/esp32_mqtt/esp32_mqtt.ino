/**
 * PROYECTO MONITOREO Y CONTROL IOT - ESTÉTICA FUTURISTA
 * FIRMWARE DE CONTROL ESP32 + ARDUINO NANO
 * 
 * Este archivo implementa el enlace de telemetría y actuador digital
 * conectándose vía protocolo MQTT a través de WiFi.
 */

#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>

// ==========================================
// CONFIGURACIÓN DE RED Y REDES IOT
// ==========================================
const char* ssid = "TU_WIFI_SSID";             // Reemplazar con SSID de la red local
const char* password = "TU_WIFI_PASSWORD";     // Reemplazar con clave de red local
const char* mqttServer = "192.168.1.100";     // IP del Host donde corre Mosquitto en Docker
const int mqttPort = 1883;

// ==========================================
// DEFINICIÓN DE HARDWARE (PINS Y RELAY)
// ==========================================
const int relayPin = 2; // Pin GPIO2 del ESP32 (LED integrado o salida al Relay del bombillo)
const int sensorPin = 34; // Pin ADC para leer sensor analógico (ej: LDR, NTC, etc.)

// ==========================================
// CLIENTES DE COMUNICACIÓN
// ==========================================
WiFiClient espClient;
PubSubClient mqttClient(espClient);

// Variables de temporización de lecturas
unsigned long ultimoEnvioSensor = 0;
const unsigned long intervaloEnvio = 5000; // Enviar telemetría cada 5 segundos (5000 ms)

// ==========================================
// FUNCIONES AUXILIARES: CONEXIÓN WIFI
// ==========================================
void conectarWiFi() {
  delay(10);
  Serial.println();
  Serial.print("📡 Iniciando conexión al SSID: ");
  Serial.println(ssid);

  WiFi.begin(ssid, password);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println("");
  Serial.println("🌐 Enlace WiFi Establecido.");
  Serial.print("📍 Dirección IP asignada: ");
  Serial.println(WiFi.localIP());
}

// ==========================================
// PUBLICACIÓN DEL ESTADO DEL BOMBILLO
// ==========================================
void publicarEstadoBombillo(const char* estado) {
  StaticJsonDocument<128> doc;
  doc["estado"] = estado;
  doc["timestamp"] = "2026-05-22T00:40:00Z"; // En producción se obtiene de NTP o servidor

  char buffer[128];
  serializeJson(doc, buffer);
  
  Serial.print("✉️ Publicando Estado Actual en MQTT: ");
  Serial.println(buffer);
  
  mqttClient.publish("dispositivo/bombillo/estado", buffer, true);
}

// ==========================================
// CALLBACK: RECEPCIÓN DE MENSAJES MQTT
// ==========================================
void procesarMensajeMqtt(char* topic, byte* payload, unsigned int length) {
  Serial.print("📥 Mensaje recibido en el tópico [");
  Serial.print(topic);
  Serial.print("]: ");

  String mensaje = "";
  for (int i = 0; i < length; i++) {
    mensaje += (char)payload[i];
  }
  Serial.println(mensaje);

  // Analizar si el tópico es de control de bombillo
  if (String(topic) == "dispositivo/bombillo/control") {
    StaticJsonDocument<256> doc;
    DeserializationError error = deserializeJson(doc, mensaje);

    if (error) {
      Serial.print("❌ Error al decodificar JSON: ");
      Serial.println(error.c_str());
      return;
    }

    const char* accion = doc["accion"];
    if (accion != NULL) {
      if (String(accion) == "ON") {
        Serial.println("💡 COMANDO RECIBIDO: ENCENDER BOMBILLO (RELAY HIGH)");
        digitalWrite(relayPin, HIGH); // Activar relay
        publicarEstadoBombillo("ON");
      } else if (String(accion) == "OFF") {
        Serial.println("🌑 COMANDO RECIBIDO: APAGAR BOMBILLO (RELAY LOW)");
        digitalWrite(relayPin, LOW);  // Desactivar relay
        publicarEstadoBombillo("OFF");
      }
    }
  }
}

// ==========================================
// FUNCIONES AUXILIARES: RECONEXIÓN MQTT
// ==========================================
void reconectarMqtt() {
  // Bucle hasta lograr enlace
  while (!mqttClient.connected()) {
    Serial.print("🔌 Intentando enlace al Broker MQTT en ");
    Serial.print(mqttServer);
    Serial.println("...");

    // Generar ID único para este cliente
    String clientId = "ESP32Client-";
    clientId += String(random(0xffff), HEX);

    if (mqttClient.connect(clientId.c_str())) {
      Serial.println("⚡ Enlace MQTT establecido.");
      // Suscribirse al canal de control remoto del bombillo
      mqttClient.subscribe("dispositivo/bombillo/control");
      Serial.println("📌 Suscrito exitosamente a: dispositivo/bombillo/control");
    } else {
      Serial.print("❌ Fallo en enlace MQTT, rc=");
      Serial.print(mqttClient.state());
      Serial.println(" - Reintentando en 5 segundos...");
      delay(5000);
    }
  }
}

// ==========================================
// CONFIGURACIÓN INICIAL (SETUP)
// ==========================================
void setup() {
  Serial.begin(115200);
  
  // Inicialización de Pines físicos
  pinMode(relayPin, OUTPUT);
  digitalWrite(relayPin, LOW); // Apagado por defecto por seguridad

  // Configurar enlace WiFi
  conectarWiFi();

  // Configurar cliente MQTT
  mqttClient.setServer(mqttServer, mqttPort);
  mqttClient.setCallback(procesarMensajeMqtt);
}

// ==========================================
// CICLO PRINCIPAL (LOOP)
// ==========================================
void loop() {
  // Asegurar que WiFi y MQTT sigan conectados
  if (WiFi.status() != WL_CONNECTED) {
    conectarWiFi();
  }
  
  if (!mqttClient.connected()) {
    reconectarMqtt();
  }

  mqttClient.loop();

  // Envío periódico de datos de telemetría (Sensores)
  unsigned long tiempoActual = millis();
  if (tiempoActual - ultimoEnvioSensor >= intervaloEnvio) {
    ultimoEnvioSensor = tiempoActual;

    // Leer pin analógico real
    int lecturaAnalogica = analogRead(sensorPin);
    
    // Convertir a valor útil (ej: simular porcentaje de señal de 0 a 100)
    float valorSimulado = (lecturaAnalogica / 4095.0) * 100.0;
    
    // Si no hay sensor real conectado, generamos un patrón senoidal futurista
    if (lecturaAnalogica == 0) {
      float waves = sin(tiempoActual / 20000.0) * 20.0 + 50.0; // Señal oscilando entre 30% y 70%
      valorSimulado = waves + random(-2, 3); // Ruido electromagnético simulado
    }

    // El dispositivo sensor en la DB tiene ID 2 por defecto
    StaticJsonDocument<128> doc;
    doc["dispositivoId"] = 2; 
    doc["valor"] = valorSimulado;

    char buffer[128];
    serializeJson(doc, buffer);

    Serial.print("📈 Transmitiendo Telemetría del Sensor: ");
    Serial.println(buffer);

    mqttClient.publish("dispositivo/sensor/datos", buffer);
  }
}
