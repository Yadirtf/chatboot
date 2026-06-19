'use strict';

const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const repo = require('../../infrastructure/db/SqliteRepository');
const { importExcel } = require('../../infrastructure/excel/ExcelImporter');
const Session = require('../../domain/entities/Session');
const Platform = require('../../domain/enums/Platform');
const FlowState = require('../../domain/enums/FlowState');

/**
 * Obtener estadísticas globales para el Dashboard.
 */
async function getDashboardStats(req, res) {
  try {
    const stats = await repo.getStats();
    res.json(stats);
  } catch (err) {
    console.error('Error al obtener estadísticas:', err);
    res.status(500).json({ error: err.message });
  }
}

/**
 * Obtener listado de productos con filtros y paginación.
 */
async function getProducts(req, res) {
  try {
    const limit = parseInt(req.query.limit, 10) || 20;
    const offset = parseInt(req.query.offset, 10) || 0;
    const { model, platform, phoneType, condition, brand } = req.query;

    const products = await repo.getAllProducts({
      limit,
      offset,
      model,
      platform,
      phoneType,
      condition,
      brand,
    });

    const total = await repo.countProducts({
      model,
      platform,
      phoneType,
      condition,
      brand,
    });

    res.json({
      products,
      pagination: {
        total,
        limit,
        offset,
      },
    });
  } catch (err) {
    console.error('Error al obtener productos:', err);
    res.status(500).json({ error: err.message });
  }
}

/**
 * Crear un nuevo producto celular.
 */
async function createProduct(req, res) {
  try {
    const data = req.body;
    if (!data.model || !data.platform || data.price === undefined) {
      return res.status(400).json({ error: 'Modelo, plataforma y precio son requeridos' });
    }

    const id = await repo.createProduct(data);
    res.status(214).json({ success: true, id, message: 'Producto creado exitosamente' });
  } catch (err) {
    console.error('Error al crear producto:', err);
    res.status(500).json({ error: err.message });
  }
}

/**
 * Actualizar un producto celular existente.
 */
async function updateProduct(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    const data = req.body;

    if (isNaN(id)) {
      return res.status(400).json({ error: 'ID inválido' });
    }

    await repo.updateProduct(id, data);
    res.json({ success: true, message: 'Producto actualizado exitosamente' });
  } catch (err) {
    console.error('Error al actualizar producto:', err);
    res.status(500).json({ error: err.message });
  }
}

/**
 * Eliminar un producto celular.
 */
async function deleteProduct(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'ID inválido' });
    }

    await repo.deleteProduct(id);
    res.json({ success: true, message: 'Producto eliminado exitosamente' });
  } catch (err) {
    console.error('Error al eliminar producto:', err);
    res.status(500).json({ error: err.message });
  }
}

/**
 * Obtener listado de sesiones de WhatsApp / Leads.
 */
async function getSessions(req, res) {
  try {
    const sessions = await repo.getAllSessions();
    res.json(sessions);
  } catch (err) {
    console.error('Error al obtener sesiones:', err);
    res.status(500).json({ error: err.message });
  }
}

/**
 * Actualizar una sesión (estado, handoff, etc.).
 */
async function updateSession(req, res) {
  try {
    const { phoneNumber } = req.params;
    const { state, context, leadData, isHandedOff } = req.body;

    const session = await repo.getOrCreateSession(phoneNumber);
    if (!session) {
      return res.status(404).json({ error: 'Sesión no encontrada' });
    }

    if (state !== undefined) session.state = state;
    if (context !== undefined) session.context = context;
    if (leadData !== undefined) session.leadData = leadData;
    if (isHandedOff !== undefined) session.isHandedOff = !!isHandedOff;

    await repo.saveSession(session);
    res.json({ success: true, session });
  } catch (err) {
    console.error('Error al actualizar sesión:', err);
    res.status(500).json({ error: err.message });
  }
}

/**
 * Eliminar una sesión de conversación.
 */
async function deleteSession(req, res) {
  try {
    const { phoneNumber } = req.params;
    await repo.deleteSession(phoneNumber);
    res.json({ success: true, message: 'Sesión eliminada exitosamente' });
  } catch (err) {
    console.error('Error al eliminar sesión:', err);
    res.status(500).json({ error: err.message });
  }
}

/**
 * Importar catálogo completo desde un archivo Excel (base64).
 */
async function importExcelController(req, res) {
  try {
    const { fileBase64 } = req.body;
    if (!fileBase64) {
      return res.status(400).json({ error: 'Falta el archivo Excel codificado en Base64' });
    }

    const base64Data = fileBase64.replace(/^data:.*;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');

    const tempDir = path.join(__dirname, '../../../data/temp');
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const tempPath = path.join(tempDir, `import_${Date.now()}.xlsx`);
    fs.writeFileSync(tempPath, buffer);

    const stats = await importExcel(tempPath);

    // Borrado seguro del archivo temporal
    try {
      fs.unlinkSync(tempPath);
    } catch (err) {
      console.warn('Advertencia: No se pudo borrar el archivo temporal Excel:', err.message);
    }

    res.json({ success: true, stats });
  } catch (err) {
    console.error('Error durante la importación de Excel:', err);
    res.status(500).json({ error: err.message });
  }
}

/**
 * Exportar base de datos a un archivo Excel estructurado por plataformas.
 */
async function exportExcelController(req, res) {
  try {
    const products = await repo.getAllProducts({ limit: 10000 });
    const wb = XLSX.utils.book_new();

    // Agrupar productos por plataforma
    const platforms = [...new Set(products.map((p) => p.platform))];

    if (platforms.length === 0) {
      // Si la BD está vacía, crear hoja por defecto
      const ws = XLSX.utils.json_to_sheet([{ Mensaje: 'Sin productos registrados' }]);
      XLSX.utils.book_append_sheet(wb, ws, 'PRODUCTOS');
    } else {
      for (const plat of platforms) {
        const platProducts = products.filter((p) => p.platform === plat);
        const data = platProducts.map((p) => ({
          ID: p.id,
          Modelo: p.model,
          Marca: p.brand || '',
          Tipo: p.phoneType,
          Condicion: p.condition,
          Precio: p.price,
          'Precio a Facturar': p.priceToBill || '',
          'Inicial 10%': p.initial10pct || '',
          'Inicial 20%': p.initial20pct || '',
          'Inicial 30%': p.initial30pct || '',
          'Inicial 40%': p.initial40pct || '',
          'Inicial 45%': p.initial45pct || '',
          'Inicial 50%': p.initial50pct || '',
        }));

        const ws = XLSX.utils.json_to_sheet(data);
        // El nombre de la hoja no debe exceder 31 caracteres ni contener caracteres especiales
        const sheetName = plat.toUpperCase().replace(/[^A-Z0-9_\-+]/g, '_').substring(0, 30);
        XLSX.utils.book_append_sheet(wb, ws, sheetName);
      }
    }

    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Disposition', 'attachment; filename="inventario_exportado.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buf);
  } catch (err) {
    console.error('Error al exportar Excel:', err);
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  getDashboardStats,
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getSessions,
  updateSession,
  deleteSession,
  importExcel: importExcelController,
  exportExcel: exportExcelController,
};
