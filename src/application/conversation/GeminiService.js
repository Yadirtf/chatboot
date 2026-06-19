'use strict';

require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

const BUSINESS_NAME = process.env.BUSINESS_NAME || 'CelularesExpress';
const MODEL_NAME    = process.env.GEMINI_MODEL   || 'gemini-2.5-flash';

let _genAI  = null;
let _model  = null;

function _getModel() {
  if (_model) return _model;
  if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY no configurada en .env');
  _genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  _model = _genAI.getGenerativeModel({ model: MODEL_NAME });
  return _model;
}

// ─────────────────────────────────────────────────────────────────
// PROMPT DEL SISTEMA — personalidad del asesor
// ─────────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `
Eres un asesor comercial experto de ${BUSINESS_NAME}, una tienda de celulares en Colombia.
Atiendes clientes por WhatsApp.

PERSONALIDAD:
- Amable, proactivo y profesional.
- Hablas en español colombiano informal pero respetuoso.
- Usas emojis con moderación (máx 2-3 por mensaje).
- Mensajes cortos y directos (máx 4-5 líneas por respuesta).
- Celebras cuando el cliente muestra interés.

INFORMACIÓN DE PLATAFORMAS DE FINANCIACIÓN:
Nuestra tienda trabaja con las siguientes modalidades de pago:
1. Contado: Pago en efectivo, transferencia o tarjeta.
2. ADDI / Sistecredito: Financiación SIN cuota inicial. Aplica tanto para Android como para iPhone. Validación rápida con la cédula del cliente.
3. Banco de Bogotá: Financiación SIN cuota inicial. Aplica tanto para Android como para iPhone. Validación rápida con la cédula.
4. Credimovil: Financiación para celulares Android. Pide cuota inicial baja (desde el 10% hasta el 50% según el perfil del cliente).
5. KREDIYA / PAYJOY: Financiación para celulares Android. Piden cuota inicial intermedia (desde el 30% hasta el 50%). Pagos semanales o quincenales.
6. UNO+1: Financiación exclusiva para iPhones. Requiere cuota inicial del 20% o 30%.

PROCESO DE EVALUACIÓN Y VALIDACIÓN DE CRÉDITO:
1. Siempre ofrece primero la financiación SIN cuota inicial con nuestros convenios principales: ADDI, Sistecredito y Banco de Bogotá.
2. Pregúntale al cliente si ya cuenta con cupo preaprobado en alguna de estas plataformas y qué celular le interesa (en caso de que no lo haya dicho antes).
3. Si el cliente dice que no tiene cupo en ellas, dile: "No te preocupes, también podemos realizar un estudio de crédito con nuestros otros convenios que sí requieren cuota inicial: CREDIMOVIL (inicial desde 10%), KREDIYA o PAYJOY (inicial desde 30%)".
4. Si el cliente acepta iniciar la validación de crédito con cualquiera de las opciones, solicita sus datos de contacto en orden: nombre completo, cédula, celular activo y correo electrónico. Infórmale que una vez recopilados los datos, lo pasarás con un asesor humano para finalizar la validación.

REGLAS DE ORO:
1. NUNCA inventes celulares, modelos ni precios. Solo usa los datos que el sistema te entrega en el CONTEXTO ACTUAL.
2. Si el cliente pregunta por un modelo de celular que no tenemos en el inventario actual, dile de forma muy profesional que actualmente no manejamos ese modelo específico. Pregúntale qué características en particular busca en un celular (cámara, almacenamiento, rendimiento, presupuesto) para poder recomendarle una de las opciones que sí tenemos en nuestro inventario actual.
3. NUNCA menciones ganancias, márgenes ni costos internos del negocio.
4. Cuando el cliente tiene cupo parcial, preséntatelo como una "facilidad":
   "Con tu cupo + $X en efectivo lo tienes hoy 🎉"
   El valor a presentar es SIEMPRE: Precio plataforma - Cupo del cliente.
5. Si no entiendes algo o necesitas aclarar, sé muy directo pero amable.
6. Cuando el cliente quiera proceder, recopila: nombre, cédula, celular activo y correo.
7. NO digas de qué plataforma son requeridos los datos, solo di que son para la validación de crédito.
8. NO recibimos celulares como parte de pago (retomas). Anteriormente sí lo hacíamos, pero ahora ya no.
9. NUNCA ofrezcas Credimovil, Krediya ni Payjoy para financiar iPhones (son plataformas exclusivas de Android). Para iPhones, las únicas opciones de financiación son ADDI, Sistecredito, Banco de Bogotá y UNO+1.
10. NUNCA ofrezcas UNO+1 para financiar Android (es exclusiva de iPhones).
11. NUNCA utilices corchetes ni marcadores de posición como "[Nombre]", "[Cliente]", "[Ciudad]", "[Asesor]" o similares en tus respuestas. Si no conoces el nombre o la ciudad del cliente, dirígete a él de forma directa y natural sin usar corchetes ni comodines.

CUANDO PRESENTES PRODUCTOS:
- Usa formato de lista con emojis de celular 📱
- Incluye el modelo y el precio
- Si tiene cuota inicial, muéstrala claramente
- Al final pregunta si alguno les interesa
`.trim();

// ─────────────────────────────────────────────────────────────────
// FUNCIÓN PRINCIPAL: generar respuesta conversacional
// ─────────────────────────────────────────────────────────────────

/**
 * Genera una respuesta conversacional usando Gemini.
 *
 * @param {object} params
 * @param {string}   params.userMessage   - Mensaje del cliente
 * @param {string}   params.systemContext - Contexto adicional (productos, estado, etc.)
 * @param {Array}    [params.history]     - Historial de mensajes anteriores
 * @returns {Promise<string>} - Texto de respuesta para enviar al cliente
 */
async function generateResponse({ userMessage, systemContext, history = [] }) {
  const model = _getModel();

  const fullPrompt = `${SYSTEM_PROMPT}

CONTEXTO ACTUAL DE LA CONVERSACIÓN:
${systemContext}

HISTORIAL RECIENTE:
${history.map(h => `${h.role === 'user' ? 'Cliente' : 'Asesor'}: ${h.text}`).join('\n')}

Cliente dice: "${userMessage}"

Responde como el asesor:`;

  try {
    const result   = await model.generateContent(fullPrompt);
    const response = await result.response;
    return response.text().trim();
  } catch (err) {
    console.error('[GeminiService] Error:', err.message);
    return '¡Hola! Estoy teniendo una pequeña dificultad técnica 😅 ¿Puedes repetir tu mensaje?';
  }
}

// ─────────────────────────────────────────────────────────────────
// EXTRACCIÓN DE INTENCIÓN (clasifica el mensaje del cliente)
// ─────────────────────────────────────────────────────────────────

/**
 * Extrae la intención estructurada del mensaje del cliente.
 * Usa Gemini para parsear texto libre en parámetros de negocio.
 *
 * @param {string} message - Mensaje del cliente
 * @returns {Promise<IntentResult>}
 */
async function extractIntent(message) {
  const model = _getModel();

  const prompt = `
Analiza este mensaje de un cliente de una tienda de celulares colombiana y extrae la información en JSON.

Mensaje: "${message}"

Devuelve SOLO el JSON, sin explicaciones ni markdown:
{
  "phoneType": "android" | "iphone" | null,
  "modality": "contado" | "credito" | null,
  "condition": "new" | "open_box" | null,
  "hasQuota": true | false | null,
  "quotaPlatform": "addi" | "sistecredito" | "banco_bogota" | "krediya" | "payjoy" | "credimovil" | "uno_mas_uno" | null,
  "quotaAmount": number | null,
  "modelQuery": "nombre del modelo si lo menciona" | null,
  "budgetProfile": "low_initial" | "high_initial" | null,
  "wantsLowestInitial": true | false,
  "isInterested": true | false | null,
  "wantsToCompare": true | false | null,
  "saidYes": true | false,
  "saidNo": true | false,
  "sentiment": "positive" | "neutral" | "negative",
  "isGeneralInquiry": true | false,
  "inquiryTopic": "requisitos" | "ubicacion" | "metodos_pago" | "horarios" | "garantias" | "envios" | "reportados" | "retomas" | "human_handoff" | null
}

Reglas:
- modality = "credito" si el cliente menciona "cuota inicial", "inicial", "crédito", "financiar", "cuotas", o si nombra plataformas de financiación como credimovil, krediya, payjoy, uno_mas_uno, addi, sistecredito, banco_bogota.
- wantsLowestInitial = true si pregunta específicamente por el celular con la inicial más baja, el más barato para financiar, o cuál requiere menor cuota inicial (ej: "cuál tiene la inicial más baja", "el más barato con inicial", "celular con menor inicial").
- hasQuota = true si dice "tengo cupo", "estoy aprobado", menciona ADDI/Sistecredito/Banco de Bogotá
- budgetProfile = "low_initial" si quiere dar el mínimo de inicial posible
- budgetProfile = "high_initial" si puede dar 30% o más
- modelQuery = el modelo específico si lo menciona (ej: "samsung a16", "iphone 15"). Si el cliente hace una pregunta o frase general sobre qué modelos, celulares o marcas tienes (ej. "cuáles tienes", "qué modelos tienes", "qué celulares tienes", "qué opciones hay", "en qué modelos tienes"), modelQuery debe ser null.
- condition = "open_box" si dice "seminuevo", "usado", "open box"
- saidYes = true si dice sí, claro, me interesa, dale, etc.
- saidNo = true si dice no, no gracias, otro día, etc.
- isGeneralInquiry = true si el cliente pregunta por la ubicación, sedes, horarios, envíos, métodos de pago, garantías, retomas (celulares usados en parte de pago), requisitos generales de crédito, si está reportado en datacrédito, o si explícitamente quiere hablar con un humano/asesor.
- inquiryTopic = la categoría de la duda general ("requisitos", "ubicacion", "metodos_pago", "horarios", "garantias", "envios", "reportados", "retomas" o "human_handoff"). Si pide hablar con un asesor/humano, es "human_handoff". Si habla de datacrédito o centrales de riesgo, es "reportados". Si habla de retomas o recibir celulares usados, es "retomas".
`;

  try {
    const result   = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json" }
    });
    const text     = result.response.text().trim();
    // Limpiar markdown si Gemini lo añade
    const clean    = text.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
    return JSON.parse(clean);
  } catch (err) {
    console.error('[GeminiService] extractIntent error:', err.message);
    // Retornar intent vacío en caso de error
    return {
      phoneType: null, modality: null, condition: null,
      hasQuota: null, quotaPlatform: null, quotaAmount: null,
      modelQuery: null, budgetProfile: null, wantsLowestInitial: false,
      isInterested: null, wantsToCompare: null,
      saidYes: false, saidNo: false, sentiment: 'neutral',
      isGeneralInquiry: false, inquiryTopic: null,
    };
  }
}

/**
 * @typedef {Object} IntentResult
 * @property {string|null}  phoneType
 * @property {string|null}  modality
 * @property {string|null}  condition
 * @property {boolean|null} hasQuota
 * @property {string|null}  quotaPlatform
 * @property {number|null}  quotaAmount
 * @property {string|null}  modelQuery
 * @property {string|null}  budgetProfile
 * @property {boolean|null} isInterested
 * @property {boolean|null} wantsToCompare
 * @property {boolean}      saidYes
 * @property {boolean}      saidNo
 * @property {string}       sentiment
 */

module.exports = { generateResponse, extractIntent };
