'use strict';

const { calculatePartialQuota } = require('../../src/application/usecases/CalculatePartialQuota');

describe('CalculatePartialQuota', () => {
  test('cupo insuficiente: cliente paga la diferencia exacta', () => {
    // Samsung A36 en ADDI: $1.730.000, cupo del cliente: $1.200.000
    const result = calculatePartialQuota({
      platformPrice: 1730000,
      clientQuota:   1200000,
    });
    expect(result.canAfford).toBe(false);
    expect(result.cashRequired).toBe(530000); // 1.730.000 - 1.200.000
  });

  test('iPhone 15 en ADDI: $3.280.000, cupo: $2.000.000', () => {
    const result = calculatePartialQuota({
      platformPrice: 3280000,
      clientQuota:   2000000,
    });
    expect(result.canAfford).toBe(false);
    expect(result.cashRequired).toBe(1280000); // 3.280.000 - 2.000.000
  });

  test('cupo suficiente: no necesita efectivo', () => {
    const result = calculatePartialQuota({
      platformPrice: 930000,
      clientQuota:   1000000,
    });
    expect(result.canAfford).toBe(true);
    expect(result.cashRequired).toBe(0);
    expect(result.surplus).toBe(70000);
  });

  test('cupo exacto: puede pagar sin efectivo', () => {
    const result = calculatePartialQuota({
      platformPrice: 780000,
      clientQuota:   780000,
    });
    expect(result.canAfford).toBe(true);
    expect(result.cashRequired).toBe(0);
  });
});
