import { Router } from 'express';
import { auditController } from '../controllers/audit.controller';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';

const router = Router();

// Solo los administradores pueden ver los logs de auditoría
router.get('/', authenticate, requireAdmin, auditController.findAll);

export default router;
