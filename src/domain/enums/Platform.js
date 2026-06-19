'use strict';

/**
 * Plataformas de venta/financiamiento disponibles.
 */
const _values = {
  ANDROID_CONTADO:   'android_contado',
  IPHONE_CONTADO:    'iphone_contado',
  KREDIYA:           'krediya',
  PAYJOY:            'payjoy',
  CREDIMOVIL:        'credimovil',
  ADDI_SISTECREDITO: 'addi_sistecredito',
  BANCO_BOGOTA:      'banco_bogota',
  UNO_MAS_UNO:       'uno_mas_uno',

  // ── Agrupaciones helpers ───────────────────────────────────────
  /** Plataformas sin cuota inicial */
  SIN_INICIAL: ['addi_sistecredito', 'banco_bogota'],

  /** Crédito Android */
  ANDROID_CREDITO: ['krediya', 'payjoy', 'credimovil', 'addi_sistecredito', 'banco_bogota'],

  /** Crédito iPhone */
  IPHONE_CREDITO: ['addi_sistecredito', 'banco_bogota', 'uno_mas_uno'],
};

const Platform = Object.freeze(_values);

module.exports = Platform;
