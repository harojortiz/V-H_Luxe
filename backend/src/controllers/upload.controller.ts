import { Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

// Configuración del almacenamiento
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = path.join(__dirname, '../../uploads');

        // Crear directorio si no existe
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }

        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        // Generar nombre único con timestamp y hash
        const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
        const ext = path.extname(file.originalname).toLowerCase();

        // Sanitizar extensión para prevenir ataques
        const safeExt = ext.replace(/[^a-z0-9.]/gi, '');
        cb(null, `${uniqueSuffix}${safeExt}`);
    },
});

// Filtro de archivos
const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Tipo de archivo no permitido. Solo se aceptan: JPEG, PNG, GIF, WEBP'));
    }
};

// Límites
const limits = {
    fileSize: 5 * 1024 * 1024, // 5MB máximo
};

// Configuración de multer
export const upload = multer({
    storage,
    fileFilter,
    limits,
});

export const uploadController = {
    // POST /upload/image
    uploadImage: async (req: Request, res: Response) => {
        try {
            if (!req.file) {
                return res.status(400).json({ error: 'No se proporcionó ninguna imagen' });
            }

            // Construir URL de la imagen
            const baseUrl = `${req.protocol}://${req.get('host')}`;
            const imageUrl = `${baseUrl}/uploads/${req.file.filename}`;

            res.status(201).json({
                message: 'Imagen subida correctamente',
                filename: req.file.filename,
                url: imageUrl,
                size: req.file.size,
                mimetype: req.file.mimetype,
            });
        } catch (error: any) {
            console.error('Error al subir imagen:', error);
            res.status(500).json({ error: 'Error al subir imagen' });
        }
    },

    // DELETE /upload/image/:filename
    deleteImage: async (req: Request, res: Response) => {
        try {
            const { filename } = req.params;

            // Sanitizar filename para prevenir path traversal
            const sanitizedFilename = path.basename(filename);

            // Validar que el filename no contenga caracteres peligrosos
            if (!/^[a-zA-Z0-9-_.]+$/.test(sanitizedFilename)) {
                return res.status(400).json({ error: 'Nombre de archivo inválido' });
            }

            const uploadDir = path.join(__dirname, '../../uploads');
            const filePath = path.join(uploadDir, sanitizedFilename);

            // Verificar que el path resuelto está dentro del directorio de uploads (prevenir path traversal)
            const resolvedPath = path.resolve(filePath);
            const resolvedUploadDir = path.resolve(uploadDir);

            if (!resolvedPath.startsWith(resolvedUploadDir)) {
                return res.status(403).json({ error: 'Acceso denegado' });
            }

            // Verificar que el archivo existe
            if (!fs.existsSync(filePath)) {
                return res.status(404).json({ error: 'Imagen no encontrada' });
            }

            // Eliminar archivo
            fs.unlinkSync(filePath);

            res.status(200).json({ message: 'Imagen eliminada correctamente' });
        } catch (error: any) {
            console.error('Error al eliminar imagen:', error);
            res.status(500).json({ error: 'Error al eliminar imagen' });
        }
    },
};
