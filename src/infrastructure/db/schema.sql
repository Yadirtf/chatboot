-- ============================================================
-- Schema SQLite — ChatBot Asesor Comercial de Celulares
-- ============================================================

CREATE TABLE IF NOT EXISTS products (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  model           TEXT NOT NULL,
  brand           TEXT,
  phone_type      TEXT NOT NULL CHECK(phone_type IN ('android','iphone')),
  condition       TEXT NOT NULL DEFAULT 'new' CHECK(condition IN ('new','open_box')),
  -- Plataforma de venta/financiamiento
  platform        TEXT NOT NULL CHECK(platform IN (
                    'android_contado',
                    'iphone_contado',
                    'krediya',
                    'payjoy',
                    'credimovil',
                    'addi_sistecredito',
                    'banco_bogota',
                    'uno_mas_uno'
                  )),
  price           REAL NOT NULL,         -- Precio plataforma (lo que ve el cliente)
  price_to_bill   REAL,                  -- Precio a facturar (solo Krediya/Payjoy)

  -- Cuotas iniciales (null si no aplica para esa plataforma)
  initial_10pct   REAL,                  -- Solo Credimovil
  initial_20pct   REAL,                  -- Solo Uno+1
  initial_20_nsc  REAL,                  -- Solo Uno+1 (interno)
  initial_30pct   REAL,                  -- Krediya, Payjoy, Credimovil, Uno+1
  initial_30_nsc  REAL,                  -- Solo Uno+1 (interno)
  initial_40pct   REAL,                  -- Krediya, Credimovil
  initial_45pct   REAL,                  -- Solo Krediya
  initial_50pct   REAL,                  -- Krediya, Credimovil

  updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_platform   ON products(platform);
CREATE INDEX IF NOT EXISTS idx_phone_type ON products(phone_type);
CREATE INDEX IF NOT EXISTS idx_brand      ON products(brand);
CREATE INDEX IF NOT EXISTS idx_model      ON products(model COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS idx_condition  ON products(condition);

-- ── Sesiones de conversación ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS sessions (
  phone_number    TEXT PRIMARY KEY,
  state           TEXT NOT NULL DEFAULT 'welcome',
  -- JSON con el contexto acumulado de la conversación
  context         TEXT NOT NULL DEFAULT '{}',
  -- JSON con los datos del lead cuando está listo para handoff
  lead_data       TEXT NOT NULL DEFAULT '{}',
  -- 1 = la conversación fue transferida a asesor humano
  is_handed_off   INTEGER NOT NULL DEFAULT 0,
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ── Trigger para actualizar updated_at en sessions ───────────────
CREATE TRIGGER IF NOT EXISTS update_sessions_timestamp
  AFTER UPDATE ON sessions
  BEGIN
    UPDATE sessions SET updated_at = CURRENT_TIMESTAMP
    WHERE phone_number = NEW.phone_number;
  END;
