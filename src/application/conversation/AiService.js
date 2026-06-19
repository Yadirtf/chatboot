'use strict';

require('dotenv').config();
const GroqService = require('./GroqService');
const GeminiService = require('./GeminiService');

// Determinar el proveedor prioritario.
// Si GEMINI_API_KEY está definida en el entorno, priorizamos Gemini, de lo contrario usamos Groq.
// Esto permite que el sistema use la clave de Groq configurada por defecto pero pase automáticamente
// a Gemini si el usuario configura su clave de API.
const hasGeminiKey = !!process.env.GEMINI_API_KEY;

console.log(`[AiService] Proveedor de IA seleccionado: ${hasGeminiKey ? 'Google Gemini' : 'Groq (Llama)'}`);

/**
 * Genera una respuesta conversacional delegando al proveedor activo.
 *
 * @param {object} params
 * @param {string}   params.userMessage   - Mensaje del cliente
 * @param {string}   params.systemContext - Contexto adicional
 * @param {Array}    [params.history]     - Historial de mensajes
 * @returns {Promise<string>}
 */
async function generateResponse({ userMessage, systemContext, history = [] }) {
  if (hasGeminiKey) {
    return GeminiService.generateResponse({ userMessage, systemContext, history });
  } else {
    return GroqService.generateResponse({ userMessage, systemContext, history });
  }
}

/**
 * Extrae la intención estructurada del mensaje del cliente delegando al proveedor activo.
 *
 * @param {string} message - Mensaje del cliente
 * @returns {Promise<IntentResult>}
 */
async function extractIntent(message) {
  if (hasGeminiKey) {
    return GeminiService.extractIntent(message);
  } else {
    return GroqService.extractIntent(message);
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
 * @property {boolean}      isGeneralInquiry
 * @property {string|null}  inquiryTopic
 */

module.exports = { generateResponse, extractIntent };
