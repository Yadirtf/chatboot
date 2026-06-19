'use strict';

const FlowState = require('../enums/FlowState');

/**
 * Entidad de dominio: Sesión de conversación.
 * Mantiene el estado y contexto de cada cliente por número de WhatsApp.
 */
class Session {
  constructor({
    phoneNumber,
    state = FlowState.WELCOME,
    context = {},
    leadData = {},
    isHandedOff = false,
  }) {
    this.phoneNumber = phoneNumber;
    this.state = state;
    /** @type {SessionContext} */
    this.context = context;
    /** @type {LeadData} */
    this.leadData = leadData;
    this.isHandedOff = isHandedOff;
  }

  /**
   * Actualiza el estado de la FSM.
   * @param {string} newState - Valor de FlowState
   */
  setState(newState) {
    this.state = newState;
  }

  /**
   * Fusiona nuevas propiedades al contexto existente.
   * @param {Partial<SessionContext>} updates
   */
  updateContext(updates) {
    this.context = { ...this.context, ...updates };
  }

  /**
   * Fusiona nuevos datos al lead.
   * @param {Partial<LeadData>} updates
   */
  updateLeadData(updates) {
    this.leadData = { ...this.leadData, ...updates };
  }

  /** Marca la sesión como transferida a asesor humano. */
  markHandedOff() {
    this.isHandedOff = true;
    this.state = FlowState.HANDOFF;
  }
}

/**
 * @typedef {Object} SessionContext
 * @property {string}  [phoneType]     - 'android' | 'iphone'
 * @property {string}  [modality]      - 'contado' | 'credito'
 * @property {string}  [condition]     - 'new' | 'open_box' (iPhone)
 * @property {boolean} [hasQuota]      - Tiene cupo preaprobado
 * @property {string}  [quotaPlatform] - Plataforma del cupo
 * @property {number}  [quotaAmount]   - Monto del cupo ($)
 * @property {string}  [platform]      - Plataforma seleccionada
 * @property {string}  [budgetProfile] - 'low_initial' | 'high_initial'
 * @property {string}  [modelInterest] - Modelo en el que el cliente mostró interés
 * @property {number}  [page]          - Página de resultados actual
 */

/**
 * @typedef {Object} LeadData
 * @property {string} [name]   - Nombre completo
 * @property {string} [cedula] - Número de cédula
 * @property {string} [phone]  - Celular activo
 * @property {string} [email]  - Correo electrónico
 */

module.exports = Session;
