'use strict';

/**
 * Estados posibles de la FSM de conversación.
 * La sesión de cada cliente avanza por estos estados.
 */
const FlowState = Object.freeze({
  // Estado inicial — bienvenida
  WELCOME: 'welcome',

  // Selección de tipo de teléfono (Android / iPhone)
  PHONE_TYPE: 'phone_type',

  // ── Rama Android ──────────────────────────────────────────────
  ANDROID_MODALITY:       'android_modality',       // ¿Contado o crédito?
  ANDROID_CREDIT_PROFILE: 'android_credit_profile', // ¿Tiene cupo preaprobado?
  ANDROID_QUOTA_AMOUNT:   'android_quota_amount',   // ¿Cuánto es tu cupo?
  ANDROID_PLATFORM_SELECT:'android_platform_select',// Elegir plataforma sin inicial
  ANDROID_BUDGET_PROFILE: 'android_budget_profile', // Sin cupo: ¿mínima inicial o más?

  // ── Rama iPhone ───────────────────────────────────────────────
  IPHONE_MODALITY:        'iphone_modality',        // ¿Contado o crédito?
  IPHONE_CONDITION:       'iphone_condition',        // ¿Nuevo o seminuevo?
  IPHONE_CREDIT_PROFILE:  'iphone_credit_profile',  // ¿Tiene cupo preaprobado?
  IPHONE_QUOTA_AMOUNT:    'iphone_quota_amount',     // ¿Cuánto es tu cupo?
  IPHONE_PLATFORM_SELECT: 'iphone_platform_select', // Elegir plataforma sin inicial

  // ── Resultado ─────────────────────────────────────────────────
  SHOWING_RESULTS: 'showing_results',   // Mostrando catálogo al cliente

  // ── Interés confirmado ────────────────────────────────────────
  CLIENT_INTERESTED:    'client_interested',    // Cliente quiere proceder
  COLLECT_NAME:         'collect_name',         // Recopilar nombre
  COLLECT_CEDULA:       'collect_cedula',       // Recopilar cédula
  COLLECT_PHONE:        'collect_phone',        // Recopilar celular activo
  COLLECT_EMAIL:        'collect_email',        // Recopilar correo
  HANDOFF:              'handoff',              // Transferido a asesor humano

  // ── Conversación libre (IA maneja todo) ───────────────────────
  FREE_CHAT: 'free_chat',
});

module.exports = FlowState;
