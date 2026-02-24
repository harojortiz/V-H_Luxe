import { Router } from 'express';
import { productsController } from '../controllers/products.controller';
import { validateUUID } from '../middleware/validateUUID';

const router = Router();

router.get('/', productsController.findAll);
router.get('/:id', validateUUID('id'), productsController.findOne);
router.post('/', productsController.create);
router.put('/:id', validateUUID('id'), productsController.update);
router.delete('/:id', validateUUID('id'), productsController.delete);

export default router;
