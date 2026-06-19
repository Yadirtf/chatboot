'use strict';

const Platform = require('../../domain/enums/Platform');

/**
 * Caso de uso: recomendar la mejor plataforma según el perfil del cliente.
 *
 * @param {object} params
 * @param {string}  params.phoneType       - 'android' | 'iphone'
 * @param {boolean} params.hasQuota        - ¿Tiene cupo preaprobado?
 * @param {boolean} params.quotaIsPartial  - ¿El cupo no alcanza para el celular?
 * @param {string}  [params.budgetProfile] - 'low_initial' | 'high_initial'
 * @returns {{ platforms: string[], reasoning: string }}
 */
function recommendPlatform({ phoneType, hasQuota, quotaIsPartial = false, budgetProfile = null }) {
  // ── iPhone ──────────────────────────────────────────────────────
  if (phoneType === 'iphone') {
    if (hasQuota) {
      return {
        platforms: [Platform.ADDI_SISTECREDITO, Platform.BANCO_BOGOTA],
        reasoning: 'sin_inicial',
      };
    }
    // Sin cupo → única opción iPhone
    return {
      platforms: [Platform.UNO_MAS_UNO],
      reasoning: 'uno_mas_uno',
    };
  }

  // ── Android ──────────────────────────────────────────────────────
  if (hasQuota && !quotaIsPartial) {
    return {
      platforms: [Platform.ADDI_SISTECREDITO, Platform.BANCO_BOGOTA],
      reasoning: 'sin_inicial',
    };
  }

  if (hasQuota && quotaIsPartial) {
    return {
      platforms: [Platform.ADDI_SISTECREDITO, Platform.BANCO_BOGOTA],
      reasoning: 'cupo_parcial',
    };
  }

  // Sin cupo Android: según perfil de presupuesto
  if (budgetProfile === 'low_initial') {
    return {
      platforms: [Platform.CREDIMOVIL],
      reasoning: 'credimovil_low',  // desde 10%
    };
  }

  // Puede dar 30% o más: comparar opciones
  return {
    platforms: [Platform.KREDIYA, Platform.PAYJOY, Platform.CREDIMOVIL],
    reasoning: 'comparar_con_inicial',
  };
}

module.exports = { recommendPlatform };
