import { Request, Response, NextFunction } from 'express';
import logger from '../lib/logger';

/**
 * Middleware to log HTTP requests
 */
export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();

    // Log when response finishes
    res.on('finish', () => {
        const duration = Date.now() - start;
        const { method, originalUrl, ip } = req;
        const { statusCode } = res;

        const logData = {
            method,
            url: originalUrl,
            statusCode,
            duration: `${duration}ms`,
            ip: ip || req.socket.remoteAddress,
            userAgent: req.get('user-agent'),
        };

        // Log based on status code
        if (statusCode >= 500) {
            logger.error('HTTP Request Error', logData);
        } else if (statusCode >= 400) {
            logger.warn('HTTP Request Warning', logData);
        } else {
            logger.http('HTTP Request', logData);
        }
    });

    next();
};
