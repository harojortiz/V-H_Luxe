import request from 'supertest';
import app from '../index';
import { generateTestToken } from './helpers';

describe('Security Tests', () => {
    describe('Authentication & Authorization', () => {
        test('Should reject access to protected route without token', async () => {
            const response = await request(app)
                .get('/customers')
                .expect(401);

            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Token no proporcionado');
        });

        test('Should reject access with invalid token', async () => {
            const response = await request(app)
                .get('/customers')
                .set('Authorization', 'Bearer invalid-token-here')
                .expect(401);

            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('inválido');
        });

        test('Should reject access with malformed Authorization header', async () => {
            const response = await request(app)
                .get('/customers')
                .set('Authorization', 'InvalidFormat token')
                .expect(401);

            expect(response.body).toHaveProperty('error');
        });

        test('Should allow access with valid token', async () => {
            const token = generateTestToken({ userId: 'test-user-id', email: 'test@example.com', role: 'USER' });

            const response = await request(app)
                .get('/customers')
                .set('Authorization', `Bearer ${token}`);

            // Debería pasar autenticación (puede fallar por otros motivos como DB, pero no por auth)
            expect(response.status).not.toBe(401);
        });

        test('Should reject non-admin user from admin routes', async () => {
            const userToken = generateTestToken({ userId: 'test-user-id', email: 'test@example.com', role: 'USER' });

            const response = await request(app)
                .post('/users')
                .set('Authorization', `Bearer ${userToken}`)
                .send({
                    name: 'Test User',
                    username: 'testuser',
                    password: 'password123',
                    role: 'USER'
                })
                .expect(403);

            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('administrador');
        });
    });

    describe('File Upload Security', () => {
        test('Should reject file upload without authentication', async () => {
            const response = await request(app)
                .post('/upload/image')
                .attach('image', Buffer.from('fake-image-data'), 'test.jpg')
                .expect(401);

            expect(response.body).toHaveProperty('error');
        });

        test('Should reject non-image file types', async () => {
            const token = generateTestToken({ userId: 'test-user-id', email: 'test@example.com', role: 'USER' });

            const response = await request(app)
                .post('/upload/image')
                .set('Authorization', `Bearer ${token}`)
                .attach('image', Buffer.from('fake-exe-data'), 'malicious.exe');

            expect(response.status).toBe(400);
        });

        test('Should reject file deletion with path traversal attempt', async () => {
            const token = generateTestToken({ userId: 'test-user-id', email: 'test@example.com', role: 'USER' });

            const response = await request(app)
                .delete('/upload/image/../../etc/passwd')
                .set('Authorization', `Bearer ${token}`)
                .expect(400);

            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('inválido');
        });

        test('Should reject file deletion with special characters', async () => {
            const token = generateTestToken({ userId: 'test-user-id', email: 'test@example.com', role: 'USER' });

            const response = await request(app)
                .delete('/upload/image/test;rm -rf /')
                .set('Authorization', `Bearer ${token}`)
                .expect(400);

            expect(response.body).toHaveProperty('error');
        });
    });

    describe('Rate Limiting', () => {
        test('Should enforce rate limits on API endpoints', async () => {
            const token = generateTestToken({ userId: 'test-user-id', email: 'test@example.com', role: 'USER' });

            // Hacer 101 peticiones rápidas (el límite es 100 en 15 minutos)
            const requests = Array(101).fill(null).map(() =>
                request(app)
                    .get('/customers')
                    .set('Authorization', `Bearer ${token}`)
            );

            const responses = await Promise.all(requests);

            // Al menos una debería ser bloqueada (429 Too Many Requests)
            const blockedRequests = responses.filter(r => r.status === 429);
            expect(blockedRequests.length).toBeGreaterThan(0);
        }, 30000); // Timeout extendido para este test
    });

    describe('Input Validation', () => {
        test('Should reject invalid UUID in route parameters', async () => {
            const token = generateTestToken({ userId: 'test-user-id', email: 'test@example.com', role: 'USER' });

            const response = await request(app)
                .get('/customers/not-a-valid-uuid')
                .set('Authorization', `Bearer ${token}`)
                .expect(400);

            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('UUID');
        });

        test('Should reject malicious SQL injection attempts', async () => {
            const token = generateTestToken({ userId: 'test-user-id', email: 'test@example.com', role: 'USER' });

            const response = await request(app)
                .post('/customers')
                .set('Authorization', `Bearer ${token}`)
                .send({
                    name: "'; DROP TABLE customers; --",
                    phone: '1234567890'
                });

            // Prisma debería prevenir la inyección SQL
            // El request puede fallar por validación, pero no debería ejecutar SQL malicioso
            expect(response.status).not.toBe(500);
        });
    });

    describe('CORS Security', () => {
        test('Should include CORS headers in responses', async () => {
            const response = await request(app)
                .get('/health')
                .expect(200);

            expect(response.headers).toHaveProperty('access-control-allow-origin');
        });

        test('Should reject requests from unauthorized origins', async () => {
            const response = await request(app)
                .options('/customers')
                .set('Origin', 'https://malicious-site.com');

            // CORS debería rechazar el origen no autorizado
            expect(response.headers['access-control-allow-origin']).not.toBe('https://malicious-site.com');
        });
    });

    describe('Security Headers (Helmet)', () => {
        test('Should include security headers in responses', async () => {
            const response = await request(app)
                .get('/health')
                .expect(200);

            // Helmet debería agregar estos headers
            expect(response.headers).toHaveProperty('x-content-type-options');
            expect(response.headers).toHaveProperty('x-frame-options');
            expect(response.headers).toHaveProperty('content-security-policy');
        });

        test('Should set X-Frame-Options to prevent clickjacking', async () => {
            const response = await request(app)
                .get('/health')
                .expect(200);

            expect(response.headers['x-frame-options']).toBeDefined();
        });
    });
});
