import rateLimit from 'express-rate-limit';

// Limitador general para toda la API
export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 1000, // Limita a 1000 peticiones por IP por ventana de 15 minutos
    standardHeaders: true, // Retorna info de rate limit en los headers `RateLimit-*`
    legacyHeaders: false, // Deshabilita los headers `X-RateLimit-*`
    message: {
        error: 'Demasiadas peticiones desde esta IP, por favor intente de nuevo después de 15 minutos'
    }
});

// Limitador estricto para rutas de autenticación (login/register)
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 100, // Limita a 100 intentos por IP por ventana de 15 minutos
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        error: 'Demasiados intentos de inicio de sesión, por favor intente de nuevo después de 15 minutos'
    }
});
