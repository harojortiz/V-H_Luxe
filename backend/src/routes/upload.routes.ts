import { Router } from 'express';
import { uploadController, upload } from '../controllers/upload.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// Subir imagen (requiere autenticación)
router.post('/image', authenticate, upload.single('image'), uploadController.uploadImage);

// Eliminar imagen (requiere autenticación)
router.delete('/image/:filename', authenticate, uploadController.deleteImage);

export default router;
