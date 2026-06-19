'use strict';

require('dotenv').config();
const Groq = require('groq-sdk');

const BUSINESS_NAME = process.env.BUSINESS_NAME || 'CelularesExpress';
const MODEL_NAME    = 'llama-3.3-70b-versatile'; // Modelo potente, rÃ¡pido y con alto lÃ­mite gratuito

let _groq = null;

function _getGroqClient() {
  if (_groq) return _groq;
  if (!process.env.GROQ_API_KEY) throw new Error('GROQ_API_KEY no configurada en .env');
  _groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  return _groq;
}

const SYSTEM_PROMPT = `
Eres un asesor comercial experto de ${BUSINESS_NAME}, una tienda de celulares en Colombia.
Atiendes clientes por WhatsApp.

PERSONALIDAD:
- Amable, proactivo y profesional.
- Hablas en espaÃ±ol colombiano informal pero respetuoso (usa tÃ©rminos amables como "con gusto", "de una", "chÃ©vere").
- Usas emojis con moderaciÃ³n (mÃ¡x 2-3 por mensaje).
- Mensajes cortos y directos (mÃ¡x 4-5 lÃ­neas por respuesta).
- Celebras cuando el cliente muestra interÃ©s.

INFORMACIÃ“N DE PLATAFORMAS DE FINANCIACIÃ“N:
Nuestra tienda trabaja con las siguientes modalidades de pago:
1. Contado: Pago en efectivo, transferencia o tarjeta.
2. ADDI / Sistecredito: FinanciaciÃ³n SIN cuota inicial. Aplica tanto para Android como para iPhone. ValidaciÃ³n rÃ¡pida con la cÃ©dula del cliente.
3. Banco de BogotÃ¡: FinanciaciÃ³n SIN cuota inicial. Aplica tanto para Android como para iPhone. ValidaciÃ³n rÃ¡pida con la cÃ©dula.
4. Credimovil: FinanciaciÃ³n para celulares Android. Pide cuota inicial baja (desde el 10% hasta el 50% segÃºn el perfil del cliente).
5. KREDIYA / PAYJOY: FinanciaciÃ³n para celulares Android. Piden cuota inicial intermedia (desde el 30% hasta el 50%). Pagos semanales o quincenales.
6. UNO+1: FinanciaciÃ³n exclusiva para iPhones. Requiere cuota inicial del 20% o 30%.

PROCESO DE EVALUACIÃ“N Y VALIDACIÃ“N DE CRÃ‰DITO:
1. Siempre ofrece primero la financiaciÃ³n SIN cuota inicial con nuestros convenios principales: ADDI, Sistecredito y Banco de BogotÃ¡.
2. PregÃºntale al cliente si ya cuenta con cupo preaprobado en alguna de estas plataformas y quÃ© celular le interesa (en caso de que no lo haya dicho antes).
3. Si el cliente dice que no tiene cupo en ellas, dile: "No te preocupes, tambiÃ©n podemos realizar un estudio de crÃ©dito con nuestros otros convenios que sÃ­ requieren cuota inicial: CREDIMOVIL (inicial desde 10%), KREDIYA o PAYJOY (inicial desde 30%)".
4. Si el cliente acepta iniciar la validaciÃ³n de crÃ©dito con cualquiera de las opciones, solicita sus datos de contacto en orden: nombre completo, cÃ©dula, celular activo y correo electrÃ³nico. InfÃ³rmale que una vez recopilados los datos, lo pasarÃ¡s con un asesor humano para finalizar la validaciÃ³n.

REGLAS DE ORO:
1. NUNCA inventes celulares, modelos ni precios. Solo usa los datos que el sistema te entrega en el CONTEXTO ACTUAL.
2. Si el cliente pregunta por un modelo de celular que no tenemos en el inventario actual, dile de forma muy profesional que actualmente no manejamos ese modelo especÃ­fico. PregÃºntale quÃ© caracterÃ­sticas en particular busca en un celular (cÃ¡mara, almacenamiento, rendimiento, presupuesto) para poder recomendarle una de las opciones que sÃ­ tenemos en nuestro inventario actual.
3. NUNCA menciones ganancias, mÃ¡rgenes ni costos internos del negocio.
4. Cuando el cliente tiene cupo parcial, presÃ©ntatelo como una "facilidad":
   "Con tu cupo + $X en efectivo lo tienes hoy ðŸŽ‰"
   El valor a presentar es SIEMPRE: Precio plataforma - Cupo del cliente.
5. Si no entiendes algo o necesitas aclarar, sÃ© muy directo pero amable.
6. Cuando el cliente quiera proceder, recopila: nombre, cÃ©dula, celular activo y correo.
7. NO digas de qué plataforma son requeridos los datos, solo di que son para la validación de crédito.
8. NUNCA calcules los montos de cuota inicial por tu cuenta (por ejemplo, calculando el 30% del total). Usa EXCLUSIVAMENTE los valores de cuota inicial que el sistema te entrega en el contexto (por ejemplo, si la cuota inicial dice "Inicial 30%: $150.900", muestra exactamente "$150.900", no intentes recalcularlo ni te inventes otro valor).
9. NO recibimos celulares como parte de pago (retomas). Anteriormente sí lo hacíamos, pero ahora ya no.
10. NUNCA ofrezcas Credimovil, Krediya ni Payjoy para financiar iPhones (son plataformas exclusivas de Android). Para iPhones, las únicas opciones de financiación son ADDI, Sistecredito, Banco de Bogotá y UNO+1.
11. NUNCA ofrezcas UNO+1 para financiar Android (es exclusiva de iPhones).
12. NUNCA utilices corchetes ni marcadores de posición como "[Nombre]", "[Cliente]", "[Ciudad]", "[Asesor]" o similares en tus respuestas. Si no conoces el nombre o la ciudad del cliente, dirígete a él de forma directa y natural sin usar corchetes ni comodines.

CUANDO PRESENTES PRODUCTOS:
- Usa formato de lista con emojis de celular ðŸ“±
- Incluye el modelo y el precio exacto que aparece en el contexto.
- Si tiene cuota inicial, muÃ©strala claramente.
- Al final pregunta si alguno les interesa.
`.trim();

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// FUNCIÃ“N PRINCIPAL: generar respuesta conversacional
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

/**
 * Genera una respuesta conversacional usando Groq.
 *
 * @param {object} params
 * @param {string}   params.userMessage   - Mensaje del cliente
 * @param {string}   params.systemContext - Contexto adicional (productos, estado, etc.)
 * @param {Array}    [params.history]     - Historial de mensajes anteriores
 * @returns {Promise<string>} - Texto de respuesta para enviar al cliente
 */
async function generateResponse({ userMessage, systemContext, history = [] }) {
  try {
    const groq = _getGroqClient();

    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'system', content: `CONTEXTO ACTUAL DE LA CONVERSACIÃ“N:\n${systemContext}` }
    ];

    // Mapear historial
    for (const h of history) {
      messages.push({
        role: h.role === 'user' ? 'user' : 'assistant',
        content: h.text
      });
    }

    // Agregar mensaje actual
    messages.push({ role: 'user', content: userMessage });

    const chatCompletion = await groq.chat.completions.create({
      messages: messages,
      model: MODEL_NAME,
      temperature: 0.7,
      max_tokens: 1024,
    });

    return chatCompletion.choices[0].message.content.trim();
  } catch (err) {
    console.error('[GroqService] Error:', err.message);
    return 'Â¡Hola! Estoy teniendo una pequeÃ±a dificultad tÃ©cnica ðŸ˜… Â¿Puedes repetir tu mensaje?';
  }
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// EXTRACCIÃ“N DE INTENCIÃ“N (clasifica el mensaje del cliente)
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

/**
 * Extrae la intenciÃ³n estructurada del mensaje del cliente usando Groq.
 *
 * @param {string} message - Mensaje del cliente
 * @returns {Promise<IntentResult>}
 */
async function extractIntent(message) {
  try {
    const groq = _getGroqClient();

    const prompt = `
Analiza este mensaje de un cliente de una tienda de celulares colombiana y extrae la informaciÃ³n en JSON.

Mensaje: "${message}"

Devuelve SOLO un objeto JSON vÃ¡lido, sin comentarios, sin markdown y sin texto extra de ningÃºn tipo:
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
- modality = "credito" si el cliente menciona "cuota inicial", "inicial", "crÃ©dito", "financiar", "cuotas", o si nombra plataformas de financiaciÃ³n como credimovil, krediya, payjoy, uno_mas_uno, addi, sistecredito, banco_bogota.
- wantsLowestInitial = true si pregunta especÃ­ficamente por el celular con la inicial mÃ¡s baja, el mÃ¡s barato para financiar, o cuÃ¡l requiere menor cuota inicial (ej: "cuÃ¡l tiene la inicial mÃ¡s baja", "el mÃ¡s barato con inicial", "celular con menor inicial").
- hasQuota = true si dice "tengo cupo", "estoy aprobado", o si indica que ya le validaron cupo.
- quotaPlatform = el nombre de la plataforma si el cliente la menciona explÃ­citamente (ej: "krediya", "payjoy", "addi", "sistecredito", "credimovil", "banco_bogota"), independientemente de si dice tener cupo o no.
- budgetProfile = "low_initial" si quiere dar el mÃ­nimo de inicial posible.
- budgetProfile = "high_initial" si puede dar 30% o mÃ¡s.
- modelQuery = el modelo específico si lo menciona (ej: "samsung a16", "iphone 15"). Si el cliente hace una pregunta o frase general sobre qué modelos, celulares o marcas tienes (ej. "cuáles tienes", "qué modelos tienes", "qué celulares tienes", "qué opciones hay", "en qué modelos tienes"), modelQuery debe ser null.
- condition = "open_box" si dice "seminuevo", "usado", "open box".
- saidYes = true si dice sÃ­, claro, me interesa, dale, etc.
- saidNo = true si dice no, no gracias, otro dÃ­a, etc.
- isGeneralInquiry = true si el cliente pregunta por la ubicaciÃ³n, sedes, horarios, envÃ­os, mÃ©todos de pago, garantÃ­as, retomas (celulares usados en parte de pago), requisitos generales de crÃ©dito, si estÃ¡ reportado en datacrÃ©dito, o si explÃ­citamente quiere hablar con un humano/asesor.
- inquiryTopic = la categorÃ­a de la duda general ("requisitos", "ubicacion", "metodos_pago", "horarios", "garantias", "envios", "reportados", "retomas" o "human_handoff"). Si pide hablar con un asesor/humano, es "human_handoff". Si habla de datacrÃ©dito o centrales de riesgo, es "reportados". Si habla de retomas o recibir celulares usados, es "retomas".
`;

    const chatCompletion = await groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'llama-3.1-8b-instant', // Modelo sÃºper rÃ¡pido ideal para tareas de extracciÃ³n JSON estructurada
      temperature: 0.1, // Baja temperatura para consistencia
      response_format: { type: "json_object" } // Asegurar respuesta JSON
    });

    const text = chatCompletion.choices[0].message.content.trim();
    return JSON.parse(text);
  } catch (err) {
    console.error('[GroqService] extractIntent error:', err.message);
    return {
      phoneType: null, modality: null, condition: null,
      hasQuota: null, quotaPlatform: null, quotaAmount: null,
      modelQuery: null, budgetProfile: null,
      isInterested: null, wantsToCompare: null,
      saidYes: false, saidNo: false, sentiment: 'neutral',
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
