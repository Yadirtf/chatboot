'use strict';

const express = require('express');
const router = express.Router();
const adminController = require('../../controllers/AdminController');

// Rutas de Estadísticas / Dashboard
router.get('/stats', adminController.getDashboardStats);

// Rutas CRUD de Productos
router.get('/products', adminController.getProducts);
router.post('/products', adminController.createProduct);
router.put('/products/:id', adminController.updateProduct);
router.delete('/products/:id', adminController.deleteProduct);

// Rutas de Importación / Exportación Excel
router.post('/products/import', adminController.importExcel);
router.get('/products/export', adminController.exportExcel);

// Rutas de Sesiones y Leads
router.get('/sessions', adminController.getSessions);
router.put('/sessions/:phoneNumber', adminController.updateSession);
router.delete('/sessions/:phoneNumber', adminController.deleteSession);

module.exports = router;
