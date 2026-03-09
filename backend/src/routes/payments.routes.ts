import { Router } from 'express';
import { paymentsController } from '../controllers/payments.controller';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticate);

// GET /payments/sale/:saleId - Obtener pagos de una venta
router.get('/sale/:saleId', paymentsController.findBySale);

// POST /payments - Crear pago
router.post('/', paymentsController.create);

// PUT /payments/:id - Actualizar pago
router.put('/:id', paymentsController.update);

// DELETE /payments/:id - Eliminar pago
router.delete('/:id', requireAdmin, paymentsController.delete);

export default router;
