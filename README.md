# 🛰️ Sistema IoT Sci-Fi de Monitoreo y Control Remoto

Este proyecto representa una solución integral de Internet de las Cosas (IoT) de estética futurista (Sci-Fi / Cockpit HUD), diseñada para monitorear telemetría en tiempo real recibida desde un dispositivo **ESP32** (o simulado) y permitir el control digital remoto de actuadores (Relay/Bombillo) a través del protocolo **MQTT**.

El ecosistema está compuesto por:
1. **Backend (NestJS)**: Servidor REST API + microservicio MQTT + difusor WebSockets (Socket.io) orquestado en **Docker Compose** junto a **PostgreSQL** y **Mosquitto Broker**.
2. **Dashboard Web**: Interfaz SPA en HTML, CSS y JS puro con diseño HUD táctico militar, visualizaciones por canvas de alta fidelidad y efectos glow neón.
3. **App Móvil (Dart / Flutter)**: Aplicación compilable nativamente para Android con tema ultra oscuro (Material 3), widgets reactivos de conmutación neón y telemetría en tiempo real.
4. **Firmware (ESP32 / Arduino C++)**: Firmware con enlace resiliente a WiFi y Broker MQTT para la lectura de telemetría analógica e interrupción de relays.

---

## 🎨 Especificaciones de Diseño y Paleta Cyber-Orange
* **Fondo profundo**: `#0a0a0a`
* **Paneles/Cards**: `#111111` con esquinas angulares de soportes brackets `[ ]`
* **Color Primario**: `#FF4500` (Naranja-Rojo Neón)
* **Texto de Datos**: `'Share Tech Mono'` (Google Fonts) para datos numéricos.
* **Títulos**: `'Orbitron'` o `'Rajdhani'` para display militar.

---

## 📦 Inicialización y Ejecución Local Rápida

> [!IMPORTANT]
> Todo el backend, base de datos y broker MQTT están totalmente automatizados mediante contenedores **Docker**. No necesitas instalar Node.js ni Postgres localmente.

### Prerrequisitos
- Tener instalado **Docker** y **Docker Desktop** (en Windows).
- (Opcional) **Android Studio** y **Flutter SDK** para emular/compilar la aplicación móvil.

### Paso 1: Levantar el Ecosistema Core (Docker)
Abre una terminal en el directorio raíz de este proyecto y ejecuta:

```bash
docker-compose up --build -d
```

Este comando descargará las imágenes e inicializará:
- Base de datos PostgreSQL en el puerto `5432`.
- Broker MQTT Mosquitto en los puertos `1883` (TCP) y `9001` (WebSockets).
- Servidor NestJS en el puerto `3000` exponiendo endpoints REST y la compuerta WebSocket.

### Paso 2: Ejecutar el Dashboard Web
El Dashboard está configurado para operar en **Modo Enlazado** (conectando con NestJS) o en **Modo Simulador Stand-Alone** (si el servidor está apagado). 

Simplemente abre el archivo:
`frontend/index.html` directamente en cualquier navegador web.
- Si deseas probar el registro o login, ingresa un correo y contraseña. Si el Docker está corriendo, se validará en la DB de Postgres. Si Docker está apagado, la interfaz detectará la desconexión automáticamente e iniciará un espectacular **Modo Simulación** para pruebas locales con espectrógrafos auto-generados.

### Paso 3: Probar la App Móvil (Flutter)
Abre la carpeta `mobile` en **Android Studio** o **VS Code**:
1. Asegura que tienes las dependencias descargadas:
   ```bash
   flutter pub get
   ```
2. Ejecuta la app en un Emulador de Android o dispositivo real conectado.
   - *Nota:* El código de la aplicación Flutter está preconfigurado para apuntar a la IP de bucle virtual del emulador de Android (`10.0.2.2`). Si deseas probarlo en un celular físico real conectado a la misma red WiFi, abre `mobile/lib/services/api_service.dart` y modifica la variable `baseUrl` con la IP de tu computadora (ej: `http://192.168.1.15:3000`).

---

## 🔐 Configuración de Canales y Tópicos MQTT

El ESP32 y el Backend intercambian datos bajo las siguientes especificaciones:

* **Telemetría de Sensor** (`dispositivo/sensor/datos`):
  - ESP32 publica periódicamente cada 5 segundos:
    ```json
    { "dispositivoId": 2, "valor": 72.5 }
    ```
* **Control Digital** (`dispositivo/bombillo/control`):
  - Backend publica al presionar el interruptor ON/OFF circular:
    ```json
    { "accion": "ON" } o { "accion": "OFF" }
    ```
* **Estado de Sincronización** (`dispositivo/bombillo/estado`):
  - ESP32 publica inmediatamente al conmutar el relay:
    ```json
    { "estado": "ON", "timestamp": "2026-05-22T00:40:00Z" }
    ```

---

## 📱 Compilación Release y Firma de la App Móvil (Flutter)

Para publicar la app en Google Play Store o generar un archivo ejecutable firmado que se pueda instalar de forma segura en cualquier dispositivo Android, sigue estos pasos:

### 1. Crear el Almacén de Claves (Keystore)
Genera una firma criptográfica única. Abre la terminal e ingresa:

**En Windows (PowerShell):**
```powershell
keytool -genkey -v -keystore c:\Users\TU_USUARIO\key.jks -storetype PKCS12 -keyalg RSA -keysize 2048 -validity 10000 -alias key
```
*(Reemplaza `TU_USUARIO` con tu nombre de usuario del sistema. Define una contraseña segura que recuerdes).*

### 2. Configurar el archivo `key.properties`
Crea un archivo llamado `key.properties` dentro de la carpeta `mobile/android/` con los siguientes datos:

```properties
storePassword=CONTRASENA_CREADA
keyPassword=CONTRASENA_CREADA
keyAlias=key
storeFile=c:/Users/TU_USUARIO/key.jks
```

### 3. Vincular la firma en Gradle
El archivo `mobile/android/app/build.gradle` ya está preconfigurado para leer este archivo y firmar automáticamente las compilaciones de release:

```groovy
def keystoreProperties = new Properties()
def keystorePropertiesFile = rootProject.file('key.properties')
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
}

android {
    ...
    signingConfigs {
        release {
            keyAlias keystoreProperties['keyAlias']
            keyPassword keystoreProperties['keyPassword']
            storeFile keystoreProperties['storeFile'] ? file(keystoreProperties['storeFile']) : null
            storePassword keystoreProperties['storePassword']
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
        }
    }
}
```

### 4. Compilar los Entregables Firmados
En la consola, sitúate dentro de la carpeta `mobile/` y corre los comandos:

* **Para compilar el APK Firmado (Instalación Directa):**
  ```bash
  flutter build apk --release
  ```
  *(El instalador final se generará en `build/app/outputs/flutter-apk/app-release.apk`)*

* **Para compilar el Android App Bundle (.aab - Requerido para subir a Google Play):**
  ```bash
  flutter build appbundle --release
  ```
  *(El bundle final se generará en `build/app/outputs/bundle/release/app-release.aab`)*

---

## 🚀 Guía de Publicación en Google Play Store

Para publicar la aplicación firmada en la tienda de Google, realiza los siguientes pasos obligatorios:

### Paso 1: Consola de Desarrollador
1. Ingresa a [Google Play Console](https://play.google.com/console/) con tu cuenta de desarrollador de Google.
2. Haz clic en **Crear aplicación**, ingresa el nombre "HUD IoT Monitor", selecciona idioma por defecto y clasifícala como "Aplicación", tipo "Gratis".

### Paso 2: Declarar la Política de Privacidad
Google Play exige que todas las aplicaciones declaren cómo manejan la información del usuario (en especial debido a que solicitamos permisos de cámara y almacenamiento externo).
1. Aloja un documento web simple de Política de Privacidad. Puedes usar servicios gratuitos como GitHub Pages o un generador de políticas en línea.
2. En la consola de Google Play, ve a **Contenido de la aplicación** -> **Política de privacidad** e ingresa la URL de tu política declarando que la app recopila datos localmente en `shared_preferences` y no comercializa información a terceros.

### Paso 3: Ficha de Play Store y Datos de Seguridad
1. Configura la **Ficha de Play Store**: Añade una descripción atractiva detallando la estética Sci-Fi/HUD, sube el icono en resolución `512x512px` (sin transparencias), el banner de portada de `1024x500px` y capturas de pantalla de la app en acción.
2. Completa el formulario de **Seguridad de los datos** (Auto-datos / Data Safety). Declara que:
   - La aplicación no comparte datos con terceros.
   - El único dato transmitido es el correo/nombre ingresado por el operador al servidor backend, y este canal de datos viaja de forma encriptada bajo protocolo HTTPS/WSS.

### Paso 4: Crear la Versión y Subir el `.aab`
1. En el panel izquierdo de la consola, navega a **Producción** (o **Prueba interna** para testeos rápidos con invitaciones).
2. Haz clic en **Crear nueva versión**.
3. Sube el archivo `app-release.aab` generado previamente en la carpeta de compilación de Flutter.
4. Completa las notas de la versión (ej: *"Lanzamiento inicial del panel de control de telemetría de ciencia ficción v1.0.0. Soporte para control de relays."*).
5. Haz clic en **Guardar** y luego en **Revisar versión**.
6. Finalmente, presiona **Iniciar lanzamiento** para enviar la aplicación a revisión por parte del equipo de Google. La revisión suele tardar entre 2 y 5 días hábiles antes de ser publicada en la tienda.
