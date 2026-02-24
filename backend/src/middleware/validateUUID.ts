import { Request, Response, NextFunction } from 'express';

/**
 * Regex for validating UUID v4 format
 */
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Validate that a string is a valid UUID v4
 */
export function isValidUUID(id: string): boolean {
    return UUID_REGEX.test(id);
}

/**
 * Middleware to validate UUID parameters
 * @param paramNames - Array of parameter names to validate (default: ['id'])
 */
export function validateUUID(...paramNames: string[]) {
    const params = paramNames.length > 0 ? paramNames : ['id'];

    return (req: Request, res: Response, next: NextFunction) => {
        for (const paramName of params) {
            const value = req.params[paramName];

            if (value && !isValidUUID(value)) {
                return res.status(400).json({
                    error: 'ID inválido',
                    message: `El parámetro '${paramName}' debe ser un UUID válido`,
                    received: value,
                });
            }
        }
        next();
    };
}

/**
 * Middleware to validate UUID in request body
 * @param fieldNames - Array of field names to validate
 */
export function validateBodyUUID(...fieldNames: string[]) {
    return (req: Request, res: Response, next: NextFunction) => {
        for (const fieldName of fieldNames) {
            const value = req.body[fieldName];

            if (value && typeof value === 'string' && !isValidUUID(value)) {
                return res.status(400).json({
                    error: 'ID inválido',
                    message: `El campo '${fieldName}' debe ser un UUID válido`,
                    received: value,
                });
            }
        }
        next();
    };
}
