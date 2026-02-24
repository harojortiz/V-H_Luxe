import { Router } from 'express';
import { analyticsController } from '../controllers/analytics.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticate);

// Resumen general
router.get('/summary', analyticsController.getSummary);

// Ventas por mes
router.get('/sales-by-month', analyticsController.getSalesByMonth);

// Ventas por categoría
router.get('/sales-by-category', analyticsController.getSalesByCategory);

// Top productos
router.get('/top-products', analyticsController.getTopProducts);

// Top clientes
router.get('/top-customers', analyticsController.getTopCustomers);

// Bajo stock
router.get('/low-stock', analyticsController.getLowStockProducts);

export default router;
