import { Router } from 'express';
import { salesController } from '../controllers/sales.controller';
import { validateUUID } from '../middleware/validateUUID';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';

const router = Router();

router.get('/', salesController.findAll);
router.post('/bulk-invoices', requireAdmin, salesController.handleBulkInvoices);
router.get('/bulk-invoices/status/:jobId', requireAdmin, salesController.getBulkJobStatus);
router.get('/bulk-invoices/download/:filename', salesController.downloadBulkZip);
router.get('/:id', validateUUID('id'), salesController.findOne);
router.post('/', salesController.create);
router.put('/:id', validateUUID('id'), salesController.update);
router.delete('/:id', requireAdmin, validateUUID('id'), salesController.delete);
router.get('/:id/invoice', validateUUID('id'), salesController.getInvoice);

export default router;
