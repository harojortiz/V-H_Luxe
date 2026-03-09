// IMPORTANTE: Sentry debe importarse PRIMERO para capturar todos los errores
import './lib/sentry';
import './config/env'; // Validar variables de entorno al inicio
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'path';
import { config } from './config/env';
import * as Sentry from '@sentry/node';
import customersRoutes from './routes/customers.routes';
import productsRoutes from './routes/products.routes';
import salesRoutes from './routes/sales.routes';
import categoriesRoutes from './routes/categories.routes';
import authRoutes from './routes/auth.routes';
import usersRoutes from './routes/users.routes';
import paymentsRoutes from './routes/payments.routes';
import uploadRoutes from './routes/upload.routes';
import analyticsRoutes from './routes/analytics.routes';
import searchRoutes from './routes/search.routes';
import auditRoutes from './routes/audit.routes';
import { salesController } from './controllers/sales.controller';
import { validateUUID } from './middleware/validateUUID';
import { errorHandler } from './middleware/errorHandler';
import { authenticate } from './middleware/auth.middleware';
import { apiLimiter } from './middleware/rateLimit';
import { requestLogger } from './middleware/requestLogger';
import logger from './lib/logger';

const app = express();
const PORT = config.port;

// Security Middleware
app.set('trust proxy', 1);

// Configurar Helmet con Content Security Policy
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", "data:", "https:", "http://localhost:8080", "http://0.0.0.0:8080", "http://localhost:3000", "http://127.0.0.1:3000"],
            connectSrc: ["'self'", "http://localhost:8080", "http://0.0.0.0:8080", "http://localhost:3000", "http://127.0.0.1:3000"],
            fontSrc: ["'self'"],
            objectSrc: ["'none'"],
            mediaSrc: ["'self'"],
            frameSrc: ["'none'"],
        },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
}));

app.use(cors({
    origin: config.allowedOrigins,
    credentials: true, // IMPORTANTE: Permitir envío de cookies
}));
app.use(apiLimiter);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser()); // Middleware para parsear cookies

// Request logging middleware
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url} from ${req.ip}`);
    next();
});
app.use(requestLogger);

// Health check
app.get('/', (req, res) => {
    res.json({
        message: 'API de Reloj Flow - Sistema de Ventas',
        version: '1.0.0',
        status: 'running',
    });
});

app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
// 1. Archivos estáticos
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// 2. Rutas públicas (Auth)
app.use('/api/auth', authRoutes);
// Mantener compatibilidad con /auth antiguo temporalmente si es necesario
app.use('/auth', authRoutes);

// Ruta pública de descarga de facturas
app.get('/api/sales/:id/invoice', salesController.getInvoice);

// 3. Rutas protegidas (API)
app.use('/api/users', authenticate, usersRoutes);
app.use('/api/customers', authenticate, customersRoutes);
app.use('/api/products', authenticate, productsRoutes);
app.use('/api/sales', authenticate, salesRoutes);
app.use('/api/categories', authenticate, categoriesRoutes);
app.use('/api/payments', authenticate, paymentsRoutes);
app.use('/api/upload', authenticate, uploadRoutes);
app.use('/api/analytics', authenticate, analyticsRoutes);
app.use('/api/search', authenticate, searchRoutes);
app.use('/api/audit', authenticate, auditRoutes);

// Error handler (debe ir al final)
// Sentry capturará errores automáticamente desde lib/sentry.ts
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada' });
});

// Iniciar servidor
app.listen(PORT, '0.0.0.0', () => {
    logger.info(`🚀 Servidor corriendo en http://0.0.0.0:${PORT}`);
    logger.info(`📊 Ambiente: ${process.env.NODE_ENV || 'development'}`);
});

export default app;
