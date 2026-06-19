'use strict';

/**
 * Módulo de entrenamiento comercial y base de conocimiento para CelRed.
 * Contiene información de sedes, horarios, métodos de pago, garantías y
 * requisitos detallados de las plataformas de financiación.
 */

const KNOWLEDGE = {
  // 🏢 UBICACIÓN Y SEDES
  ubicacion: `
Nuestras sedes físicas de CelRed en Colombia:

📍 DEPARTAMENTO DE PUTUMAYO:
- Puerto Asís: Calle 10 # 24-18, Barrio El Carmen.
- Mocoa: Carrera B # 11-138, Avenida Colombia.
- La Hormiga: Calle 7 # 5-19, frente a la Alcaldía (Valle del Guamuez).
- Orito: Carrera 11 # 7-29, Barrio Marco Fidel Suárez.

📍 DEPARTAMENTO DE NARIÑO:
- Ipiales (Ed. Markus): Carrera 6 # 13-05, Esquina Edificio Markus.
- Ipiales (CC Zafiro): Centro Comercial Zafiro, Local 123 (Carrera 6 # 11-51).
- Ipiales (CC Victoria Plaza): Centro Comercial Victoria Plaza, Local 101A (Carrera 7 # 9-39).
- Pasto (Local 1): Calle 16 # 23-82, Local 1.
- Pasto (CC Liceo): Centro Comercial Liceo, Local 103 (Calle 19 # 27-54).
- Pasto (CC Sebastián de Belalcázar): Centro Comercial Sebastián de Belalcázar, Local 6A.
- Túquerres: Carrera 14 con Calle 20, Esquina.

📍 DEPARTAMENTO DE ANTIOQUIA:
- Medellín: Centro Comercial Premium Plaza, Local 1301.

*Nota:* Hacemos envíos nacionales asegurados a cualquier rincón de Colombia.
`.trim(),

  // 🕒 HORARIOS DE ATENCIÓN
  horarios: `
Horarios de atención de CelRed:
- Lunes a Sábado: 9:00 AM a 7:00 PM (Jornada continua).
- Domingos y Festivos: No abrimos al público, pero puedes dejarnos tu mensaje y te responderemos a primera hora el lunes.
`.trim(),

  // 💵 MÉTODOS DE PAGO (CONTADO)
  metodos_pago: `
Métodos de pago aceptados para compras de contado:
- Transferencias bancarias sin costo: Bancolombia, Nequi, Daviplata y Banco de Bogotá.
- Efectivo: Directamente en nuestra sede física.
*Nota:* No manejamos sistema de pago contraentrega fuera de Cali. Para envíos nacionales, el pago debe realizarse previamente.
`.trim(),

  // 📦 ENVÍOS Y ENTREGAS
  envios: `
Información sobre envíos y entregas:
- En Mocoa: Contamos con servicio de domicilio. Se te cobrara un excedente dependiendo tu ubicación.
- Envíos Nacionales: Enviamos de forma 100% asegurada a todo el país a través de Servientrega o Interrapidísimo.
- El costo del envío nacional varía entre $15.000 y $50.000 según la ciudad y se demora de 1 a 3 días hábiles en llegar.
`.trim(),

  // 🛡️ GARANTÍAS
  garantias: `
Políticas de garantía de CelRed:
- Celulares Nuevos: Cuentan con 1 año (12 meses) de garantía oficial directa con el fabricante (Apple, Samsung, Xiaomi, etc.) por cualquier falla técnica de fábrica.
- Celulares Seminuevos / Open Box: Tienen 1 mes de garantía directa con nuestra tienda. Antes de entregarse al cliente, probamos exhaustivamente todas sus funcionalidades para certificar que esté en perfecto estado de funcionamiento, dándole total tranquilidad al cliente.
*Exclusiones:* Ninguna garantía cubre daños por golpes, pantallas rotas, humedad, sobrecargas eléctricas o manipulación de software no autorizado.
`.trim(),

  // 🔄 RETOMAS / CELULARES USADOS COMO PARTE DE PAGO
  retomas: `
Políticas de retoma de CelRed:
- NO recibimos celulares usados en parte de pago. Anteriormente lo hacíamos, pero actualmente ya no manejamos esa opción. Todos nuestros métodos de financiación y contado requieren pago monetario.
`.trim(),

  // 💳 REQUISITOS GENERALES DE FINANCIACIÓN
  requisitos: `
Requisitos específicos por plataforma de financiación:

1. ADDI (Android e iPhone — Sin Inicial):
   - Cédula de ciudadanía física original (no contraseña, no fotocopia).
   - Celular con cuenta de WhatsApp activa.
   - Correo electrónico personal.
   - Ser mayor de edad y no requiere historial crediticio (sujeto a su propio análisis interno).

2. SISTECREDITO (Android e iPhone — Sin Inicial):
   - Cédula de ciudadanía original.
   - Número de celular personal y correo electrónico.
   - La aprobación es instantánea (de 5 a 10 minutos).

3. BANCO DE BOGOTÁ (Android e iPhone — Sin Inicial):
   - Cédula original.
   - Excelente comportamiento financiero (no tener reportes graves recientes).
   - Proceso de validación biométrica en la tienda o por enlace digital.

4. CREDIMOVIL (Android — Cuota Inicial desde 10%):
   - Cédula de ciudadanía.
   - Cuota inicial desde el 10% del valor del celular.
   - Ideal para personas sin historial crediticio o reportadas.

5. KREDIYA / PAYJOY (Android — Cuota Inicial desde 30%):
   - Cédula original colombiana.
   - Cuota inicial del 30% al 50%.
   - Celular Android compatible (se instala una aplicación de seguridad para el pago).
   - ¡NO importa si estás reportado en Datacrédito! Aprobación garantizada con la inicial.

6. UNO+1 (Exclusivo iPhone — Cuota Inicial del 20% o 30%):
   - Cédula colombiana original.
   - Cuota inicial obligatoria del 20% o 30% del valor del iPhone.
   - Verificación rápida con huella/datos en minutos.
`.trim(),

  // ⚠️ CLIENTES REPORTADOS EN CENTRALES DE RIESGO
  reportados: `
Información para clientes reportados en Datacrédito o Centrales de Riesgo:
- Si estás reportado, es muy probable que ADDI, Sistecredito o Banco de Bogotá rechacen tu solicitud ya que exigen buen puntaje.
- ¡Pero no te preocupes! Tenemos opciones especiales para ti si buscas Android:
  - **CREDIMOVIL**: Financiamos con una cuota inicial baja (desde el 10%) y NO consultan reportes.
  - **KREDIYA / PAYJOY**: Financiamos con cuota inicial (desde el 30%) y garantizamos la aprobación sin importar tu historial o reportes en centrales de riesgo.
  - El saldo restante lo pagas en cómodas cuotas quincenales o mensuales.
- Si buscas iPhone y estás reportado, la plataforma **UNO+1** evalúa cada caso individualmente requiriendo una inicial del 20% al 30%.
`.trim(),

  // 👤 TRANSFERENCIA A ASESOR
  human_handoff: `
El cliente solicita ser atendido por una persona real o asesor comercial humano.
Explícale amablemente que en breves momentos un asesor de nuestra tienda tomará la conversación para continuar de forma personalizada.
`.trim(),
};

/**
 * Retorna la información de entrenamiento comercial de un tema específico.
 * @param {string} topic - Tema a consultar
 * @returns {string} - Información en formato de texto
 */
function getTopic(topic) {
  if (!topic) return '';
  return KNOWLEDGE[topic] || '';
}

/**
 * Retorna un resumen general de toda la base de conocimiento para inyectar en el prompt principal.
 */
function getFullKnowledgeSummary() {
  return `
=== INFORMACIÓN COMERCIAL DE CELRED ===
${KNOWLEDGE.ubicacion}

${KNOWLEDGE.horarios}

${KNOWLEDGE.metodos_pago}

${KNOWLEDGE.envios}

${KNOWLEDGE.garantias}

${KNOWLEDGE.retomas}
  `.trim();
}

module.exports = {
  getTopic,
  getFullKnowledgeSummary,
  KNOWLEDGE
};
