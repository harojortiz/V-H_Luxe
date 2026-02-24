import { Router } from 'express';
import { salesController } from '../controllers/sales.controller';
import { validateUUID } from '../middleware/validateUUID';

const router = Router();

router.get('/', salesController.findAll);
router.get('/:id', validateUUID('id'), salesController.findOne);
router.post('/', salesController.create);
router.put('/:id', validateUUID('id'), salesController.update);
router.delete('/:id', validateUUID('id'), salesController.delete);
router.get('/:id/invoice', validateUUID('id'), salesController.getInvoice);

export default router;
