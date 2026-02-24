import { Request, Response, NextFunction } from 'express';
import logger from '../lib/logger';

export const errorHandler = (
    err: any,
    req: Request,
    res: Response,
    next: NextFunction
) => {
    logger.error('Error occurred', {
        error: err.message,
        stack: err.stack,
        name: err.name,
        code: err.code,
        method: req.method,
        url: req.originalUrl,
        ip: req.ip || req.socket.remoteAddress,
    });

    if (err.name === 'ZodError') {
        return res.status(400).json({
            error: 'Validación fallida',
            details: err.errors,
        });
    }

    if (err.code === 'P2002') {
        return res.status(409).json({
            error: 'Registro duplicado',
            field: err.meta?.target,
        });
    }

    if (err.code === 'P2025') {
        return res.status(404).json({
            error: 'Registro no encontrado',
        });
    }

    res.status(500).json({
        error: 'Error interno del servidor',
        message: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
};
