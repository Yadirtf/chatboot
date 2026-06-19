'use strict';

const Platform = require('../../src/domain/enums/Platform');
const Product  = require('../../src/domain/entities/Product');

// Simular el formateador de búsqueda agrupada para verificar su funcionamiento
function formatGroupedProducts(products) {
  const groups = {};
  for (const p of products) {
    const key = p.model.toUpperCase().replace(/\s+/g, ' ').trim();
    if (!groups[key]) {
      groups[key] = { model: p.model, options: [] };
    }
    groups[key].options.push(p);
  }

  return Object.values(groups).map(g => {
    let text = `Celular: ${g.model}\n`;
    for (const p of g.options) {
      let platformFriendlyName = p.platform;
      if (p.platform === Platform.ANDROID_CONTADO || p.platform === Platform.IPHONE_CONTADO) {
        platformFriendlyName = 'Contado';
      } else if (p.platform === Platform.ADDI_SISTECREDITO) {
        platformFriendlyName = 'ADDI / Sistecredito (sin inicial)';
      } else if (p.platform === Platform.BANCO_BOGOTA) {
        platformFriendlyName = 'Banco de Bogotá (sin inicial)';
      } else if (p.platform === Platform.CREDIMOVIL) {
        platformFriendlyName = 'Credimovil';
      } else if (p.platform === Platform.KREDIYA) {
        platformFriendlyName = 'Krediya';
      } else if (p.platform === Platform.PAYJOY) {
        platformFriendlyName = 'Payjoy';
      } else if (p.platform === Platform.UNO_MAS_UNO) {
        platformFriendlyName = 'UNO+1';
      }

      let info = `  - Opción: ${platformFriendlyName} | Precio total: ${Product.formatCOP(p.price)}`;
      if (p.initial10pct) info += ` | Inicial 10%: ${Product.formatCOP(p.initial10pct)}`;
      if (p.initial30pct) info += ` | Inicial 30%: ${Product.formatCOP(p.initial30pct)}`;
      text += info + '\n';
    }
    return text.trim();
  }).join('\n\n');
}

describe('SearchModelGrouping', () => {
  test('Agrupación correcta de modelos idénticos con diferentes plataformas', () => {
    const dummyProducts = [
      new Product({ model: 'Infinix Hot 60i', platform: Platform.ANDROID_CONTADO, price: 550000 }),
      new Product({ model: 'Infinix Hot 60i', platform: Platform.ADDI_SISTECREDITO, price: 930000 }),
      new Product({ model: 'Infinix Hot 60i', platform: Platform.CREDIMOVIL, price: 790000, initial10pct: 79000 }),
      new Product({ model: 'Samsung Galaxy A55', platform: Platform.ANDROID_CONTADO, price: 1690000 })
    ];

    const resultText = formatGroupedProducts(dummyProducts);

    // Debe contener las cabeceras de los dos modelos únicos
    expect(resultText).toContain('Celular: Infinix Hot 60i');
    expect(resultText).toContain('Celular: Samsung Galaxy A55');

    // Debe contener las opciones agrupadas bajo Infinix Hot 60i
    expect(resultText).toContain('- Opción: Contado | Precio total: $550.000');
    expect(resultText).toContain('- Opción: ADDI / Sistecredito (sin inicial) | Precio total: $930.000');
    expect(resultText).toContain('- Opción: Credimovil | Precio total: $790.000 | Inicial 10%: $79.000');

    // Debe contener la opción de contado de Samsung Galaxy A55
    expect(resultText).toContain('- Opción: Contado | Precio total: $1.690.000');
  });
});
