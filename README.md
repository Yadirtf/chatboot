# 📱 ChatBot WhatsApp — Asesor Comercial de Celulares

Chatbot inteligente para WhatsApp que actúa como asesor comercial de una tienda de celulares. Usa **Google Gemini 1.5 Flash** para conversación natural en español y consulta precios en tiempo real desde tu archivo Excel.

---

## 🚀 Configuración Inicial

### 1. Instalar dependencias
```bash
npm install
```

### 2. Configurar variables de entorno
```bash
copy .env.example .env
```
Edita `.env` y completa:
- `GEMINI_API_KEY` → Obtén gratis en [aistudio.google.com](https://aistudio.google.com/app/apikey)
- `TWILIO_ACCOUNT_SID` y `TWILIO_AUTH_TOKEN` → Desde tu consola de [Twilio](https://console.twilio.com)
- `BUSINESS_NAME` → Nombre de tu negocio
- `ADVISOR_WHATSAPP` → Tu número de WhatsApp (formato: `whatsapp:+57XXXXXXXXXX`)

### 3. Importar precios desde Excel
```bash
npm run import-excel
```
Esto lee `data/PRECIOS_INVENTARIO.xlsx` y carga todos los productos en la base de datos.

### 4. Iniciar el servidor
```bash
npm run dev    # Desarrollo (con auto-reload)
npm start      # Producción
```

---

## 🔄 Actualizar Precios

Cuando actualices los precios en Excel:
1. Reemplaza el archivo `data/PRECIOS_INVENTARIO.xlsx`
2. Ejecuta: `npm run import-excel`
3. ¡Listo! Los nuevos precios están activos inmediatamente.

---

## 🧪 Pruebas Locales con Twilio Sandbox

### Paso 1: Exponer el servidor con Cloudflare Tunnel
Puedes usar el túnel gratuito de Cloudflare (vía `untun`) ya configurado en el proyecto. No requiere registro ni descargas manuales:
```bash
npm run tunnel
```
Copia la URL temporal generada (ej: `https://xxxxxx.trycloudflare.com`).

### Paso 2: Configurar Twilio Sandbox
1. Ve a [Twilio Console → Messaging → WhatsApp Sandbox](https://console.twilio.com/us1/develop/sms/try-it-out/whatsapp-learn)
2. En **"When a message comes in"** pega: `https://xxxxxx.trycloudflare.com/webhook`
3. Método: `HTTP POST`

### Paso 3: Conectar tu WhatsApp al Sandbox
Envía el código del sandbox (ej: `join happy-tiger`) al número de Twilio Sandbox desde tu WhatsApp.

### Paso 4: ¡Probar!
Escribe cualquier mensaje al número del Sandbox y el bot responderá.

---

## 📁 Estructura del Proyecto

```
chatboot/
├── src/
│   ├── domain/              # Entidades y enums del negocio
│   ├── application/         # Casos de uso y motor de conversación
│   ├── infrastructure/      # DB, Excel, WhatsApp
│   └── interfaces/          # HTTP server y controladores
├── scripts/
│   └── import-excel.js      # Actualizar precios
├── data/
│   ├── PRECIOS_INVENTARIO.xlsx
│   └── database.sqlite      # Generado automáticamente
├── tests/                   # Tests unitarios
└── .env                     # Credenciales (NO subir a git)
```

---

## 🛠️ Comandos

| Comando | Descripción |
|---|---|
| `npm run dev` | Iniciar servidor en desarrollo |
| `npm start` | Iniciar servidor en producción |
| `npm run import-excel` | Actualizar precios desde Excel |
| `npm run tunnel` | Exponer servidor local con Cloudflare Tunnel |
| `npm test` | Ejecutar tests unitarios |

---

## 💡 Plataformas de Financiamiento Soportadas

| Plataforma | Tipo | Cuota Inicial |
|---|---|---|
| Contado Android | Android | No aplica |
| Contado iPhone | iPhone | No aplica |
| KREDIYA | Android | 30%–50% |
| PAYJOY | Android | 30%–50% |
| CREDIMOVIL | Android | 10%–50% |
| ADDI / Sistecredito | Android + iPhone | Sin inicial |
| Banco de Bogotá | Android + iPhone | Sin inicial |
| UNO+1 | iPhone | 20%–30% |
