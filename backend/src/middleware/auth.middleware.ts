import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env';

const JWT_SECRET = config.jwtSecret;

export interface AuthRequest extends Request {
    userId?: string;
    userEmail?: string;
    userRole?: string;
}

export const authenticate = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        // Intentar obtener token de cookies primero (más seguro)
        let token = req.cookies?.accessToken;

        // Fallback: intentar obtener de Authorization header (para compatibilidad)
        if (!token) {
            const authHeader = req.headers.authorization;
            if (authHeader && authHeader.startsWith('Bearer ')) {
                token = authHeader.substring(7);
            }
        }

        if (!token) {
            return res.status(401).json({ error: 'No autorizado - Token no proporcionado' });
        }

        try {
            const decoded = jwt.verify(token, JWT_SECRET) as {
                userId: string;
                email: string;
                role: string;
            };

            req.userId = decoded.userId;
            req.userEmail = decoded.email;
            req.userRole = decoded.role;

            next();
        } catch (error) {
            return res.status(401).json({ error: 'Token inválido o expirado' });
        }
    } catch (error) {
        console.error('Error en middleware de autenticación:', error);
        return res.status(500).json({ error: 'Error de autenticación' });
    }
};

export const requireAdmin = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
) => {
    if (req.userRole !== 'ADMIN') {
        return res.status(403).json({ error: 'Acceso denegado - Se requiere rol de administrador' });
    }
    next();
};
