import { Router } from 'express';
import { customersController } from '../controllers/customers.controller';
import { validateUUID } from '../middleware/validateUUID';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';

const router = Router();

router.get('/findAll', customersController.findAll);
router.get('/:id', validateUUID('id'), customersController.findOne);
router.post('/', customersController.create);
router.put('/:id', validateUUID('id'), customersController.update);
router.delete('/:id', requireAdmin, validateUUID('id'), customersController.delete);

export default router;
