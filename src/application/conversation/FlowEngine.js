'use strict';

const FlowState              = require('../../domain/enums/FlowState');
const Platform               = require('../../domain/enums/Platform');
const repo                   = require('../../infrastructure/db/SqliteRepository');
const { getPhonesByPlatform }  = require('../usecases/GetPhonesByPlatform');
const { searchPhoneByName }    = require('../usecases/SearchPhoneByName');
const { calculatePartialQuota } = require('../usecases/CalculatePartialQuota');
const { recommendPlatform }    = require('../usecases/RecommendPlatform');
const { getLowestInitialPhone } = require('../usecases/GetLowestInitialPhone');
const { generateResponse, extractIntent } = require('./AiService');
const KnowledgeBase          = require('./KnowledgeBase');
const Product                = require('../../domain/entities/Product');

const BUSINESS_NAME  = process.env.BUSINESS_NAME || 'CelularesExpress';
const PAGE_SIZE      = 8; // Productos por página en WhatsApp

// ─────────────────────────────────────────────────────────────────
// FLOW ENGINE — Orquestador principal
// ─────────────────────────────────────────────────────────────────

/**
 * Procesa el mensaje de un cliente y devuelve la respuesta del bot.
 *
 * @param {string} phoneNumber - Número WhatsApp del cliente
 * @param {string} message     - Mensaje de texto recibido
 * @returns {Promise<string>}  - Respuesta a enviar
 */
async function processMessage(phoneNumber, message) {
  const session = await repo.getOrCreateSession(phoneNumber);

  // Si ya fue transferido a asesor, ignorar mensajes del bot
  if (session.isHandedOff) {
    return null; // El asesor humano maneja la conversación
  }

  // Inicializar historial si no existe
  if (!session.context.history) {
    session.context.history = [];
  }

  // Buscar modelo específico si el cliente lo menciona en cualquier estado
  const lowerMsg = message.trim().toLowerCase();

  let response;

  try {
    response = await _dispatch(session, message, lowerMsg);
  } catch (err) {
    console.error(`[FlowEngine] Error procesando mensaje de ${phoneNumber}:`, err);
    response = '⚠️ Tuve un problema técnico. Por favor intenta de nuevo en un momento.';
  }

  // Guardar el turno en el historial si la respuesta no es nula y no hubo handoff
  if (response && !session.isHandedOff) {
    session.context.history.push({ role: 'user', text: message });
    session.context.history.push({ role: 'assistant', text: response });

    // Limitar el historial a los últimos 10 mensajes
    if (session.context.history.length > 10) {
      session.context.history = session.context.history.slice(-10);
    }
  }

  await repo.saveSession(session);
  return response;
}

// ─────────────────────────────────────────────────────────────────
// DISPATCHER — enruta según estado actual
// ─────────────────────────────────────────────────────────────────

async function _dispatch(session, message, lower) {
  const state = session.state;

  // ── Recopilación de datos del lead (estados secuenciales) ──────
  if (state === FlowState.COLLECT_NAME)   return _collectName(session, message);
  if (state === FlowState.COLLECT_CEDULA) return _collectCedula(session, message);
  if (state === FlowState.COLLECT_PHONE)  return _collectPhone(session, message);
  if (state === FlowState.COLLECT_EMAIL)  return _collectEmail(session, message);

  // ── Para los demás estados, extraer intención con IA ──────────
  const intent = await extractIntent(message);

  // Truco de contexto: si el usuario especifica una plataforma o una modalidad, pero no repite el modelo,
  // recuperamos el último modelo buscado del contexto.
  if ((intent.modality || intent.quotaPlatform) && !intent.modelQuery && session.context.lastSearchQuery) {
    intent.modelQuery = session.context.lastSearchQuery;
  }

  // Atajo global: si el cliente pregunta por la cuota inicial más baja
  if (intent.wantsLowestInitial) {
    return _handleLowestInitialInquiry(session, intent, message);
  }

  // Atajo global: si el cliente busca un modelo específico
  if (intent.modelQuery) {
    return _handleModelSearch(session, intent, message);
  }

  // Atajo global: si es una duda general o FAQ (ubicación, horarios, envíos, métodos de pago, reportados, asesor humano)
  if (intent.isGeneralInquiry && intent.inquiryTopic) {
    return _handleGeneralInquiry(session, intent, message);
  }

  switch (state) {
    case FlowState.WELCOME:
      return _handleWelcome(session, intent, message);

    case FlowState.PHONE_TYPE:
      return _handlePhoneType(session, intent, message);

    case FlowState.ANDROID_MODALITY:
      return _handleAndroidModality(session, intent, message);

    case FlowState.ANDROID_CREDIT_PROFILE:
      return _handleAndroidCreditProfile(session, intent, message);

    case FlowState.ANDROID_QUOTA_AMOUNT:
      return _handleAndroidQuotaAmount(session, intent, message);

    case FlowState.ANDROID_PLATFORM_SELECT:
      return _handleAndroidPlatformSelect(session, intent, message);

    case FlowState.ANDROID_BUDGET_PROFILE:
      return _handleAndroidBudgetProfile(session, intent, message);

    case FlowState.IPHONE_MODALITY:
      return _handleIphoneModality(session, intent, message);

    case FlowState.IPHONE_CONDITION:
      return _handleIphoneCondition(session, intent, message);

    case FlowState.IPHONE_CREDIT_PROFILE:
      return _handleIphoneCreditProfile(session, intent, message);

    case FlowState.IPHONE_QUOTA_AMOUNT:
      return _handleIphoneQuotaAmount(session, intent, message);

    case FlowState.IPHONE_PLATFORM_SELECT:
      return _handleIphonePlatformSelect(session, intent, message);

    case FlowState.SHOWING_RESULTS:
      return _handleShowingResults(session, intent, message);

    case FlowState.CLIENT_INTERESTED:
      return _handleClientInterested(session, intent, message);

    default:
      return _handleWelcome(session, intent, message);
  }
}

// ─────────────────────────────────────────────────────────────────
// ESTADOS
// ─────────────────────────────────────────────────────────────────

async function _handleWelcome(session, intent, message) {
  // Si ya tenemos suficiente info del primer mensaje, ir directo
  if (intent.phoneType) {
    session.updateContext({ phoneType: intent.phoneType });
    if (intent.phoneType === 'android') {
      session.setState(FlowState.ANDROID_MODALITY);
      return _handleAndroidModality(session, intent, message);
    } else {
      session.setState(FlowState.IPHONE_MODALITY);
      return _handleIphoneModality(session, intent, message);
    }
  }

  session.setState(FlowState.PHONE_TYPE);
  return await generateResponse({ history: session.context.history || [], userMessage: message,
    systemContext: `El cliente acaba de iniciar la conversación. Salúdalo cálidamente y pregúntale qué tipo de celular le interesa: Android o iPhone. Preséntate como asesor de ${BUSINESS_NAME}.`,
  });
}

async function _handlePhoneType(session, intent, message) {
  if (!intent.phoneType) {
    return await generateResponse({ history: session.context.history || [], userMessage: message,
      systemContext: 'El cliente no especificó si quiere Android o iPhone. Pídele amablemente que elija una de las dos opciones.',
    });
  }

  session.updateContext({ phoneType: intent.phoneType });

  if (intent.phoneType === 'android') {
    session.setState(FlowState.ANDROID_MODALITY);
    return await generateResponse({ history: session.context.history || [], userMessage: message,
      systemContext: 'El cliente quiere Android. Pregúntale si va a pagar de contado o a crédito.',
    });
  } else {
    session.setState(FlowState.IPHONE_MODALITY);
    return await generateResponse({ history: session.context.history || [], userMessage: message,
      systemContext: 'El cliente quiere iPhone. Pregúntale si va a pagar de contado o a crédito.',
    });
  }
}

// ── ANDROID ──────────────────────────────────────────────────────

async function _handleAndroidModality(session, intent, message) {
  const modality = intent.modality;

  if (!modality) {
    return await generateResponse({ history: session.context.history || [], userMessage: message,
      systemContext: 'El cliente quiere Android pero no especificó si es contado o crédito. Pregúntale.',
    });
  }

  session.updateContext({ modality });

  if (modality === 'contado') {
    session.updateContext({ platform: Platform.ANDROID_CONTADO });
    session.setState(FlowState.SHOWING_RESULTS);
    return _showCatalog(session, Platform.ANDROID_CONTADO, 'android');
  }

  session.setState(FlowState.ANDROID_CREDIT_PROFILE);
  return await generateResponse({ history: session.context.history || [], userMessage: message,
    systemContext: 'El cliente quiere Android a crédito. Pregúntale si tiene cupo preaprobado en ADDI, Sistecredito o Banco de Bogotá.',
  });
}

async function _handleAndroidCreditProfile(session, intent, message) {
  if (intent.hasQuota === null) {
    return await generateResponse({ history: session.context.history || [], userMessage: message,
      systemContext: 'No está claro si tiene cupo preaprobado. Pregúntale de forma directa: ¿tienes cupo aprobado en ADDI, Sistecredito o Banco de Bogotá?',
    });
  }

  session.updateContext({ hasQuota: intent.hasQuota });

  if (intent.hasQuota) {
    session.setState(FlowState.ANDROID_PLATFORM_SELECT);

    // Si ya mencionó qué plataforma
    if (intent.quotaPlatform) {
      return _handleAndroidPlatformSelect(session, intent, message);
    }

    return await generateResponse({ history: session.context.history || [], userMessage: message,
      systemContext: 'El cliente tiene cupo preaprobado. Pregúntale en cuál plataforma: ADDI, Sistecredito o Banco de Bogotá.',
    });
  }

  // No tiene cupo → preguntar perfil de presupuesto
  session.setState(FlowState.ANDROID_BUDGET_PROFILE);
  return await generateResponse({ history: session.context.history || [], userMessage: message,
    systemContext: `El cliente no tiene cupo preaprobado en Android. 
Explícale que tenemos otras opciones de financiamiento que sí requieren cuota inicial:
- CREDIMOVIL: desde el 10% de cuota inicial (la más baja disponible)
- KREDIYA y PAYJOY: desde el 30% de cuota inicial
Pregúntale si prefiere dar el mínimo posible de cuota inicial o puede dar el 30% o más.`,
  });
}

async function _handleAndroidQuotaAmount(session, intent, message) {
  const amount = intent.quotaAmount || _extractNumber(message);

  if (!amount) {
    return await generateResponse({ history: session.context.history || [], userMessage: message,
      systemContext: 'El cliente no especificó el monto de su cupo. Pídele que diga aproximadamente cuánto tiene de cupo.',
    });
  }

  session.updateContext({ quotaAmount: amount });
  session.setState(FlowState.ANDROID_PLATFORM_SELECT);

  // Determinar qué plataforma usar según quotaPlatform guardado
  const platform = session.context.platform || Platform.ADDI_SISTECREDITO;
  return _showCatalogWithPartialQuota(session, platform, 'android', amount);
}

async function _handleAndroidPlatformSelect(session, intent, message) {
  const platformMap = {
    addi:          Platform.ADDI_SISTECREDITO,
    sistecredito:  Platform.ADDI_SISTECREDITO,
    'banco':       Platform.BANCO_BOGOTA,
    'bogota':      Platform.BANCO_BOGOTA,
  };

  let platform = null;
  if (intent.quotaPlatform) {
    platform = platformMap[intent.quotaPlatform] || null;
  }

  // Intentar detectar plataforma del texto
  if (!platform) {
    const lower = message.toLowerCase();
    if (lower.includes('addi') || lower.includes('sistecredito') || lower.includes('siste')) {
      platform = Platform.ADDI_SISTECREDITO;
    } else if (lower.includes('banco') || lower.includes('bogot')) {
      platform = Platform.BANCO_BOGOTA;
    }
  }

  if (!platform) {
    return await generateResponse({ history: session.context.history || [], userMessage: message,
      systemContext: 'No quedó claro cuál plataforma tiene el cliente. Pregúntale específicamente: ¿ADDI, Sistecredito o Banco de Bogotá?',
    });
  }

  session.updateContext({ platform });

  // ¿El cupo alcanza o es parcial?
  if (session.context.quotaAmount) {
    return _showCatalogWithPartialQuota(session, platform, 'android', session.context.quotaAmount);
  }

  // Preguntar si el cupo alcanza o es parcial
  session.setState(FlowState.ANDROID_QUOTA_AMOUNT);
  return await generateResponse({ history: session.context.history || [], userMessage: message,
    systemContext: `El cliente tiene cupo en ${platform}. Pregúntale si su cupo alcanza para el celular que quiere, o si quiere saber cuánto debe complementar. Si dice que sí alcanza, muéstrale el catálogo. Si no está seguro, pregunta el monto aproximado de su cupo.`,
  });
}

async function _handleAndroidBudgetProfile(session, intent, message) {
  const profile = intent.budgetProfile;

  if (!profile) {
    return await generateResponse({ history: session.context.history || [], userMessage: message,
      systemContext: 'No quedó claro si el cliente prefiere la cuota inicial más baja (Credimovil 10%) o puede dar más (Krediya/Payjoy 30%). Pregúntale directamente.',
    });
  }

  session.updateContext({ budgetProfile: profile });

  if (profile === 'low_initial') {
    session.updateContext({ platform: Platform.CREDIMOVIL });
    session.setState(FlowState.SHOWING_RESULTS);
    return _showCatalog(session, Platform.CREDIMOVIL, 'android');
  }

  // Puede dar 30%: mostrar comparación Krediya/Payjoy
  session.updateContext({ platform: Platform.KREDIYA });
  session.setState(FlowState.SHOWING_RESULTS);
  return _showCatalog(session, Platform.KREDIYA, 'android');
}

// ── IPHONE ────────────────────────────────────────────────────────

async function _handleIphoneModality(session, intent, message) {
  const modality = intent.modality;

  if (!modality) {
    return await generateResponse({ history: session.context.history || [], userMessage: message,
      systemContext: 'El cliente quiere iPhone pero no especificó si es contado o crédito. Pregúntale.',
    });
  }

  session.updateContext({ modality });

  if (modality === 'contado') {
    session.setState(FlowState.IPHONE_CONDITION);
    return await generateResponse({ history: session.context.history || [], userMessage: message,
      systemContext: 'El cliente quiere iPhone de contado. Pregúntale si lo quiere Nuevo o Seminuevo (Open Box, en perfecto estado a menor precio).',
    });
  }

  session.setState(FlowState.IPHONE_CREDIT_PROFILE);
  return await generateResponse({ history: session.context.history || [], userMessage: message,
    systemContext: 'El cliente quiere iPhone a crédito. Pregúntale si tiene cupo preaprobado en ADDI, Sistecredito o Banco de Bogotá.',
  });
}

async function _handleIphoneCondition(session, intent, message) {
  const condition = intent.condition;
  const lower = message.toLowerCase();

  let resolvedCondition = condition;
  if (!resolvedCondition) {
    if (lower.includes('nuevo') || lower.includes('new')) resolvedCondition = 'new';
    if (lower.includes('semi') || lower.includes('open') || lower.includes('usado')) resolvedCondition = 'open_box';
  }

  if (!resolvedCondition) {
    return await generateResponse({ history: session.context.history || [], userMessage: message,
      systemContext: 'El cliente no especificó si quiere iPhone nuevo o seminuevo. Pregúntale.',
    });
  }

  session.updateContext({ condition: resolvedCondition, platform: Platform.IPHONE_CONTADO });
  session.setState(FlowState.SHOWING_RESULTS);
  return _showCatalog(session, Platform.IPHONE_CONTADO, 'iphone', resolvedCondition);
}

async function _handleIphoneCreditProfile(session, intent, message) {
  if (intent.hasQuota === null) {
    return await generateResponse({ history: session.context.history || [], userMessage: message,
      systemContext: 'No quedó claro si tiene cupo preaprobado para iPhone. Pregúntale directamente.',
    });
  }

  session.updateContext({ hasQuota: intent.hasQuota });

  if (intent.hasQuota) {
    session.setState(FlowState.IPHONE_PLATFORM_SELECT);
    if (intent.quotaPlatform) {
      return _handleIphonePlatformSelect(session, intent, message);
    }
    return await generateResponse({ history: session.context.history || [], userMessage: message,
      systemContext: 'El cliente tiene cupo para iPhone. Pregúntale en cuál plataforma: ADDI, Sistecredito o Banco de Bogotá.',
    });
  }

  // Sin cupo → UNO+1
  session.updateContext({ platform: Platform.UNO_MAS_UNO });
  session.setState(FlowState.SHOWING_RESULTS);
  return _showCatalog(session, Platform.UNO_MAS_UNO, 'iphone');
}

async function _handleIphoneQuotaAmount(session, intent, message) {
  const amount = intent.quotaAmount || _extractNumber(message);
  if (!amount) {
    return await generateResponse({ history: session.context.history || [], userMessage: message,
      systemContext: 'El cliente no especificó el monto de su cupo iPhone. Pídele que indique aproximadamente cuánto tiene.',
    });
  }
  session.updateContext({ quotaAmount: amount });
  const platform = session.context.platform || Platform.ADDI_SISTECREDITO;
  return _showCatalogWithPartialQuota(session, platform, 'iphone', amount);
}

async function _handleIphonePlatformSelect(session, intent, message) {
  const lower = message.toLowerCase();
  let platform = null;

  if (lower.includes('addi') || lower.includes('sistecredito') || lower.includes('siste')) {
    platform = Platform.ADDI_SISTECREDITO;
  } else if (lower.includes('banco') || lower.includes('bogot')) {
    platform = Platform.BANCO_BOGOTA;
  }

  if (!platform && intent.quotaPlatform) {
    if (intent.quotaPlatform === 'addi' || intent.quotaPlatform === 'sistecredito') platform = Platform.ADDI_SISTECREDITO;
    if (intent.quotaPlatform === 'banco_bogota') platform = Platform.BANCO_BOGOTA;
  }

  if (!platform) {
    return await generateResponse({ history: session.context.history || [], userMessage: message,
      systemContext: 'No quedó clara la plataforma de cupo para iPhone. Pregunta: ¿ADDI, Sistecredito o Banco de Bogotá?',
    });
  }

  session.updateContext({ platform });

  if (session.context.quotaAmount) {
    return _showCatalogWithPartialQuota(session, platform, 'iphone', session.context.quotaAmount);
  }

  session.setState(FlowState.IPHONE_QUOTA_AMOUNT);
  return await generateResponse({ history: session.context.history || [], userMessage: message,
    systemContext: `El cliente tiene cupo en ${platform} para iPhone. Pregúntale si su cupo alcanza o quiere calcular cuánto debe complementar. Si necesita ayuda, pídele el monto aproximado de su cupo.`,
  });
}

// ── RESULTADO ─────────────────────────────────────────────────────

async function _handleShowingResults(session, intent, message) {
  // Ver más productos (paginación)
  const cleanLower = message.trim().toLowerCase();
  const isPagination = ['ver más', 'ver mas', 'mas', 'siguiente', 'siguientes'].includes(cleanLower) || cleanLower === 'next';
  if (isPagination) {
    const nextPage = (session.context.page || 1) + 1;
    session.updateContext({ page: nextPage });
    return _showCatalog(
      session,
      session.context.platform,
      session.context.phoneType,
      session.context.condition,
      nextPage,
    );
  }

  // Cliente interesado
  if (intent.saidYes || intent.isInterested) {
    session.setState(FlowState.CLIENT_INTERESTED);
    return _handleClientInterested(session, intent, message);
  }

  // Busca un modelo específico
  if (intent.modelQuery) {
    return _handleModelSearch(session, intent, message);
  }

  // Respuesta general con IA
  const currentPlatform = session.context.platform;
  let platformDesc = 'nuestro catálogo de celulares';
  if (currentPlatform === Platform.ANDROID_CONTADO) platformDesc = 'celulares Android de contado';
  else if (currentPlatform === Platform.IPHONE_CONTADO) platformDesc = 'iPhones de contado';
  else if (currentPlatform === Platform.KREDIYA) platformDesc = 'celulares Android financiados por Krediya';
  else if (currentPlatform === Platform.PAYJOY) platformDesc = 'celulares Android financiados por Payjoy';
  else if (currentPlatform === Platform.CREDIMOVIL) platformDesc = 'celulares Android financiados por Credimovil';
  else if (currentPlatform === Platform.ADDI_SISTECREDITO) platformDesc = 'celulares financiados por ADDI o Sistecredito (sin inicial)';
  else if (currentPlatform === Platform.BANCO_BOGOTA) platformDesc = 'celulares financiados por Banco de Bogotá (sin inicial)';
  else if (currentPlatform === Platform.UNO_MAS_UNO) platformDesc = 'iPhones financiados por UNO+1';

  return await generateResponse({ history: session.context.history || [], userMessage: message,
    systemContext: `El cliente está viendo el catálogo de ${platformDesc}.
Responde a su consulta. Si te pide que le expliques las opciones, explícales en detalle cómo funciona cada plataforma de financiación de la tienda (ADDI/Sistecredito, Banco de Bogotá, Credimovil, Krediya, Payjoy, UNO+1).
Si pregunta por un modelo en específico, dile que lo vas a buscar.
Si quiere continuar con alguno, anímalo a iniciar el proceso y confirmar sus datos de contacto.`,
  });
}

async function _handleClientInterested(session, intent, message) {
  if (intent.saidNo) {
    session.setState(FlowState.SHOWING_RESULTS);
    return await generateResponse({ history: session.context.history || [], userMessage: message,
      systemContext: 'El cliente no quiere proceder por ahora. Despídete amablemente y dile que aquí estás cuando quiera.',
    });
  }

  session.setState(FlowState.COLLECT_NAME);
  return await generateResponse({ history: session.context.history || [], userMessage: message,
    systemContext: `El cliente quiere proceder con la compra. Exprésale emoción y dile que necesitas unos datos para continuar el proceso. 
Pídele primero su nombre completo.`,
  });
}

// ── RECOPILACIÓN DE DATOS DEL LEAD ────────────────────────────────

async function _collectName(session, message) {
  const name = message.trim();
  if (name.split(' ').length < 2 || name.length < 5) {
    return '¿Me puedes dar tu nombre completo por favor? 😊';
  }
  session.updateLeadData({ name });
  session.setState(FlowState.COLLECT_CEDULA);
  return `Gracias ${name.split(' ')[0]}! 👍\n¿Cuál es tu número de cédula?`;
}

async function _collectCedula(session, message) {
  const cedula = message.replace(/\D/g, '').trim();
  if (cedula.length < 6) {
    return '¿Me das tu número de cédula completo? (solo los números)';
  }
  session.updateLeadData({ cedula });
  session.setState(FlowState.COLLECT_PHONE);
  return '¿Cuál es tu número de celular activo? 📱';
}

async function _collectPhone(session, message) {
  const phone = message.replace(/\D/g, '').trim();
  if (phone.length < 7) {
    return '¿Me das tu número de celular completo?';
  }
  session.updateLeadData({ phone });
  session.setState(FlowState.COLLECT_EMAIL);
  return '¿Y tu correo electrónico? 📧';
}

async function _collectEmail(session, message) {
  const email = message.trim().toLowerCase();
  if (!email.includes('@') || !email.includes('.')) {
    return '¿Me das un correo electrónico válido? (debe tener @ y punto)';
  }
  session.updateLeadData({ email });
  session.markHandedOff();

  const name = session.leadData.name?.split(' ')[0] || 'Cliente';
  return `¡Listo ${name}! 🎉 Ya tengo todo lo que necesito.\n\nUn asesor tomará esta conversación muy pronto para completar tu proceso. ¡Gracias por tu interés y hasta pronto! 😊`;
}

// ─────────────────────────────────────────────────────────────────
// HELPERS DE CATÁLOGO
// ─────────────────────────────────────────────────────────────────

async function _showCatalog(session, platform, phoneType, condition = null, page = 1) {
  session.updateContext({ platform, phoneType, condition, page });
  session.setState(FlowState.SHOWING_RESULTS);

  const { products, hasMore, total } = await getPhonesByPlatform({
    platform, phoneType, condition, page,
  });

  if (!products.length) {
    return await generateResponse({ history: session.context.history || [], userMessage: '',
      systemContext: `No se encontraron productos para la plataforma ${platform}. Discúlpate e invita al cliente a explorar otras opciones.`,
    });
  }

  const lines = _buildProductList(products, platform);
  const footer = hasMore
    ? `\n_(Mostrando ${(page-1)*PAGE_SIZE+1}-${Math.min(page*PAGE_SIZE, total)} de ${total}. Escribe *"ver más"* para continuar)_`
    : `\n_(${total} opciones disponibles)_`;

  const header = _getPlatformHeader(platform, condition);

  const catalog = `${header}\n\n${lines}${footer}\n\n¿Te interesa alguno? Cuéntame el número 👆`;

  return catalog;
}

async function _showCatalogWithPartialQuota(session, platform, phoneType, quotaAmount) {
  session.updateContext({ platform, phoneType });
  session.setState(FlowState.SHOWING_RESULTS);

  const { products } = await getPhonesByPlatform({ platform, phoneType, page: 1 });

  if (!products.length) {
    return 'No encontré productos disponibles para esa plataforma en este momento.';
  }

  const lines = products.slice(0, PAGE_SIZE).map((p, i) => {
    const { cashRequired, canAfford } = calculatePartialQuota({
      platformPrice: p.price,
      clientQuota:   quotaAmount,
    });

    const priceStr = Product.formatCOP(p.price);

    if (canAfford) {
      return `${i+1}️⃣ *${p.model}*\n   💰 ${priceStr} — ✅ ¡Tu cupo alcanza completo!`;
    } else {
      const cashStr = Product.formatCOP(cashRequired);
      return `${i+1}️⃣ *${p.model}*\n   💰 ${priceStr}\n   💵 Complementas: *${cashStr}* en efectivo o transferencia`;
    }
  }).join('\n\n');

  return `📱 *Opciones con tu cupo de ${Product.formatCOP(quotaAmount)}:*\n\n${lines}\n\n¿Te interesa alguno? 😊`;
}

async function _handleModelSearch(session, intent, message) {
  // 1. Actualizar contexto persistente según lo detectado en el mensaje
  const updatedContext = { lastSearchQuery: intent.modelQuery };
  if (intent.phoneType) updatedContext.phoneType = intent.phoneType;
  if (intent.modality) updatedContext.modality = intent.modality;
  if (intent.condition) updatedContext.condition = intent.condition;
  session.updateContext(updatedContext);

  const currentPhoneType = session.context.phoneType;
  const currentModality = session.context.modality;

  // 2. Determinar plataforma adecuada para filtrar en base al contexto
  let platformFilter = null;
  if (currentPhoneType === 'iphone' && currentModality === 'contado') {
    platformFilter = Platform.IPHONE_CONTADO;
  } else if (currentPhoneType === 'android' && currentModality === 'contado') {
    platformFilter = Platform.ANDROID_CONTADO;
  } else if (session.context.platform) {
    platformFilter = session.context.platform;
  }

  // Si cambia explícitamente de modalidad, limpiar/actualizar el filtro de plataforma
  if (intent.modality === 'contado') {
    if (currentPhoneType === 'iphone') {
      platformFilter = Platform.IPHONE_CONTADO;
    } else if (currentPhoneType === 'android') {
      platformFilter = Platform.ANDROID_CONTADO;
    }
  } else if (intent.modality === 'credito') {
    if (platformFilter === Platform.IPHONE_CONTADO || platformFilter === Platform.ANDROID_CONTADO) {
      platformFilter = null;
      session.updateContext({ platform: null });
    }
  }

  // Si el cliente pide específicamente un operador o plataforma de crédito
  const platformMap = {
    addi:          Platform.ADDI_SISTECREDITO,
    sistecredito:  Platform.ADDI_SISTECREDITO,
    banco_bogota:  Platform.BANCO_BOGOTA,
    credimovil:    Platform.CREDIMOVIL,
    krediya:       Platform.KREDIYA,
    payjoy:        Platform.PAYJOY,
    uno_mas_uno:   Platform.UNO_MAS_UNO,
  };
  if (intent.quotaPlatform && platformMap[intent.quotaPlatform]) {
    platformFilter = platformMap[intent.quotaPlatform];
    session.updateContext({ platform: platformFilter });
  }

  // 3. Buscar modelos en base de datos con el filtro
  let results = await searchPhoneByName({
    query:    intent.modelQuery,
    platform: platformFilter,
  });

  // Si no se encontró nada filtrado, buscar globalmente
  if (!results.length && platformFilter) {
    results = await searchPhoneByName({
      query:    intent.modelQuery,
      platform: null,
    });
  }

  if (!results.length) {
    return await generateResponse({ history: session.context.history || [], userMessage: message,
      systemContext: `El cliente buscó "${intent.modelQuery}" pero no tenemos ese modelo exacto en nuestro inventario. Explícale de forma muy profesional que actualmente no manejamos ese modelo específico y pregúntale qué características en particular busca en un celular (cámara, almacenamiento, rendimiento, presupuesto) para poder recomendarle una de las opciones que sí tenemos en nuestro inventario actual.`,
    });
  }

  // Guardar tipo de teléfono automáticamente según los resultados
  if (!session.context.phoneType && results[0]) {
    session.updateContext({ phoneType: results[0].phoneType });
  }

  // 4. Formatear lista de modelos agrupados para alimentar el contexto de la IA
  const groups = {};
  for (const p of results.slice(0, 15)) {
    const key = p.model.toUpperCase().replace(/\s+/g, ' ').trim();
    if (!groups[key]) {
      groups[key] = { model: p.model, options: [] };
    }
    groups[key].options.push(p);
  }

  const resultsContext = Object.values(groups).map(g => {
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
      if (p.initial20pct) info += ` | Inicial 20%: ${Product.formatCOP(p.initial20pct)}`;
      if (p.initial30pct) info += ` | Inicial 30%: ${Product.formatCOP(p.initial30pct)}`;
      if (p.initial40pct) info += ` | Inicial 40%: ${Product.formatCOP(p.initial40pct)}`;
      if (p.initial45pct) info += ` | Inicial 45%: ${Product.formatCOP(p.initial45pct)}`;
      if (p.initial50pct) info += ` | Inicial 50%: ${Product.formatCOP(p.initial50pct)}`;
      
      text += info + '\n';
    }
    return text.trim();
  }).join('\n\n');

  // Transicionar estado
  session.setState(FlowState.SHOWING_RESULTS);
  if (platformFilter) {
    session.updateContext({ platform: platformFilter });
  }

  // 5. Generar respuesta con la personalidad del asesor
  return await generateResponse({ history: session.context.history || [], userMessage: message,
    systemContext: `El cliente buscó el modelo "${intent.modelQuery}".
Aquí están los resultados del inventario real (solo estos modelos están disponibles, no hables de otros):
${resultsContext}

REGLAS DE RESPUESTA:
- Presenta estas opciones de forma agrupada por celular (lista cada celular y debajo de él sus opciones de pago: contado, crédito sin inicial, crédito con inicial con sus cuotas iniciales correspondientes).
- Sé muy atento, natural y conversacional (usa emojis correspondientes).
- Si el cliente pregunta específicamente por una modalidad o plataforma, enfócate principalmente en ella pero menciónale las otras brevemente como alternativa.
- NUNCA te inventes cuotas iniciales ni recalcules porcentajes. Muestra exactamente los valores que aparecen en el inventario provisto.
- Termina preguntando si alguno le llama la atención o si prefiere iniciar la validación de crédito.`,
  });
}

async function _handleLowestInitialInquiry(session, intent, message) {
  let phoneType = intent.phoneType || session.context.phoneType;

  if (!phoneType) {
    session.setState(FlowState.PHONE_TYPE);
    return await generateResponse({ history: session.context.history || [], userMessage: message,
      systemContext: 'El cliente preguntó por la cuota inicial más baja pero no especificó si busca Android o iPhone. Pregúntale amablemente cuál de los dos prefiere para poder darle el dato exacto.',
      history: session.context.history || [],
    });
  }

  const products = await getLowestInitialPhone({ phoneType, query: intent.modelQuery });

  if (!products || products.length === 0) {
    return await generateResponse({ history: session.context.history || [], userMessage: message,
      systemContext: `El cliente preguntó por la inicial más baja para ${phoneType === 'android' ? 'Android' : 'iPhone'}, pero no se encontraron productos disponibles en el inventario que requieran cuota inicial. Explícale amablemente.`,
      history: session.context.history || [],
    });
  }

  const productsList = products.map((p) => {
    const lowest = p.getLowestInitial();
    if (!lowest) return null;
    const priceStr = Product.formatCOP(p.price);
    const initialStr = Product.formatCOP(lowest.val);
    const platformName = p.platform === Platform.CREDIMOVIL ? 'Credimovil' 
      : p.platform === Platform.UNO_MAS_UNO ? 'UNO+1' 
      : p.platform === Platform.KREDIYA ? 'Krediya' 
      : p.platform === Platform.PAYJOY ? 'Payjoy' : p.platform;
    return `📱 *${p.model}*\n   - Precio total: ${priceStr}\n   - Cuota inicial (${lowest.pct}%): *${initialStr}* con ${platformName}`;
  }).filter(Boolean).join('\n\n');

  const sysPrompt = `
El cliente preguntó por el celular con la cuota inicial más baja para ${phoneType === 'android' ? 'Android' : 'iPhone'}.
Aquí están las opciones reales del inventario (solo menciona estas opciones y sus valores):
${productsList}

REGLAS DE RESPUESTA:
1. Presenta las opciones de menor cuota inicial que se encontraron de forma muy clara y amable.
2. Explica que estas opciones requieren esa cuota inicial baja (el 10% en Android con Credimovil o el 20% en iPhone con UNO+1).
3. EXPLICAR CLARAMENTE EL PROCESO DE VALIDACIÓN:
   Dile al cliente que para acceder a estas opciones realizamos una validación de crédito rápida con su cédula. Aclara explícitamente que el porcentaje y valor exacto de la cuota inicial final dependerá del resultado de este estudio/validación en el sistema.
4. Termina preguntando si le gustaría iniciar el proceso de validación o ver el catálogo completo.
`;

  session.updateContext({ phoneType, platform: products[0].platform });
  session.setState(FlowState.SHOWING_RESULTS);

  return await generateResponse({ history: session.context.history || [], userMessage: message,
    systemContext: sysPrompt.trim(),
    history: session.context.history || [],
  });
}

// ─────────────────────────────────────────────────────────────────
// MANEJADOR DE CONSULTAS GENERALES (FAQ)
// ─────────────────────────────────────────────────────────────────

async function _handleGeneralInquiry(session, intent, message) {
  const topicContext = KnowledgeBase.getTopic(intent.inquiryTopic);

  // Caso especial: Solicitud de asesor humano
  if (intent.inquiryTopic === 'human_handoff') {
    session.markHandedOff();
    return `Entendido. Te voy a transferir con un asesor humano en este momento para continuar con tu atención personalizada. ¡Un gusto ayudarte y que tengas un excelente día! 😊`;
  }

  const fullKnowledge = KnowledgeBase.getFullKnowledgeSummary();

  const response = await generateResponse({ history: session.context.history || [], userMessage: message,
    systemContext: `El cliente está haciendo una consulta general sobre el tema: "${intent.inquiryTopic}".
Información específica sobre este tema de entrenamiento:
${topicContext}

Información general de CelRed:
${fullKnowledge}

El estado actual de la conversación es: "${session.state}".

REGLAS DE RESPUESTA:
1. Responde de forma clara, directa y en español de Colombia (sé amable y conversacional).
2. Limítate a responder utilizando exclusivamente la información de entrenamiento comercial anterior. No inventes direcciones, horarios ni términos.
3. Si la duda es sobre clientes "reportados", aclara de forma positiva que sí financiamos Android con Credimovil (inicial desde 10%) o Krediya/Payjoy (inicial desde 30%) ya que no miran centrales de riesgo.
4. Al final de tu respuesta, invita sutilmente al cliente a continuar con el proceso donde se quedó de forma muy natural (por ejemplo, si estaba seleccionando Android o iPhone, recuérdale elegir uno).`
  });

  return response;
}

// ─────────────────────────────────────────────────────────────────
// FORMATEADORES
// ─────────────────────────────────────────────────────────────────

function _buildProductList(products, platform) {
  return products.map((p, i) => {
    let extra = '';
    if (platform === Platform.CREDIMOVIL && p.initial10pct) {
      extra = `\n   📥 Inicial 10%: *${Product.formatCOP(p.initial10pct)}*`;
    } else if ((platform === Platform.KREDIYA || platform === Platform.PAYJOY) && p.initial30pct) {
      extra = `\n   📥 Inicial 30%: *${Product.formatCOP(p.initial30pct)}*`;
    } else if (platform === Platform.UNO_MAS_UNO) {
      const ini20 = p.initial20pct ? `20%: ${Product.formatCOP(p.initial20pct)}` : '';
      const ini30 = p.initial30pct ? `30%: ${Product.formatCOP(p.initial30pct)}` : '';
      extra = `\n   📥 Inicial — ${[ini20, ini30].filter(Boolean).join(' | ')}`;
    }
    return `${i+1}️⃣ *${p.model}*\n   💰 ${Product.formatCOP(p.price)}${extra}`;
  }).join('\n\n');
}

function _getPlatformHeader(platform, condition) {
  const headers = {
    [Platform.ANDROID_CONTADO]:   '📱 *Celulares Android — Precio de Contado*',
    [Platform.IPHONE_CONTADO]:    condition === 'open_box'
                                    ? '📱 *iPhones Seminuevo (Open Box) — Contado*'
                                    : '📱 *iPhones Nuevos — Precio de Contado*',
    [Platform.KREDIYA]:           '💳 *Celulares Android — KREDIYA*\nCuota inicial desde el *30%*',
    [Platform.PAYJOY]:            '💳 *Celulares Android — PAYJOY*\nCuota inicial desde el *30%*',
    [Platform.CREDIMOVIL]:        '💳 *Celulares Android — CREDIMOVIL*\nCuota inicial desde el *10%* 🔥',
    [Platform.ADDI_SISTECREDITO]: '💳 *Financiación sin cuota inicial*\n_(ADDI / Sistecredito)_',
    [Platform.BANCO_BOGOTA]:      '💳 *Financiación sin cuota inicial*\n_(Banco de Bogotá)_',
    [Platform.UNO_MAS_UNO]:       '💳 *iPhones — UNO+1*\nCuota inicial 20% o 30%',
  };
  return headers[platform] || '📱 *Catálogo disponible*';
}

/** Extrae el primer número de un texto (para montos de cupo). */
function _extractNumber(text) {
  const match = text.replace(/\./g, '').match(/\d{5,}/);
  return match ? parseInt(match[0], 10) : null;
}

module.exports = { processMessage };
