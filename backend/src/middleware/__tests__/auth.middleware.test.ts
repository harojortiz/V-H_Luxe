import { Request, Response, NextFunction } from 'express';
import { authenticate, requireAdmin, AuthRequest } from '../auth.middleware';
import { createAdminToken, createUserToken } from '../../test/helpers';

describe('Auth Middleware', () => {
    let mockRequest: Partial<AuthRequest>;
    let mockResponse: Partial<Response>;
    let nextFunction: NextFunction;

    beforeEach(() => {
        mockRequest = {
            headers: {},
        };
        mockResponse = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
        };
        nextFunction = jest.fn();
    });

    describe('authenticate', () => {
        it('should reject request without authorization header', async () => {
            await authenticate(
                mockRequest as AuthRequest,
                mockResponse as Response,
                nextFunction
            );

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                error: 'No autorizado - Token no proporcionado',
            });
            expect(nextFunction).not.toHaveBeenCalled();
        });

        it('should reject request with invalid authorization format', async () => {
            mockRequest.headers = {
                authorization: 'InvalidFormat token123',
            };

            await authenticate(
                mockRequest as AuthRequest,
                mockResponse as Response,
                nextFunction
            );

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(nextFunction).not.toHaveBeenCalled();
        });

        it('should reject request with invalid token', async () => {
            mockRequest.headers = {
                authorization: 'Bearer invalid-token',
            };

            await authenticate(
                mockRequest as AuthRequest,
                mockResponse as Response,
                nextFunction
            );

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                error: 'Token inválido o expirado',
            });
            expect(nextFunction).not.toHaveBeenCalled();
        });

        it('should accept request with valid token', async () => {
            const token = createUserToken();
            mockRequest.headers = {
                authorization: `Bearer ${token}`,
            };

            await authenticate(
                mockRequest as AuthRequest,
                mockResponse as Response,
                nextFunction
            );

            expect(mockRequest.userId).toBe('test-user-id-123');
            expect(mockRequest.userEmail).toBe('test@example.com');
            expect(mockRequest.userRole).toBe('USER');
            expect(nextFunction).toHaveBeenCalled();
            expect(mockResponse.status).not.toHaveBeenCalled();
        });

        it('should accept admin token', async () => {
            const token = createAdminToken();
            mockRequest.headers = {
                authorization: `Bearer ${token}`,
            };

            await authenticate(
                mockRequest as AuthRequest,
                mockResponse as Response,
                nextFunction
            );

            expect(mockRequest.userRole).toBe('ADMIN');
            expect(nextFunction).toHaveBeenCalled();
        });
    });

    describe('requireAdmin', () => {
        it('should reject non-admin users', async () => {
            mockRequest.userRole = 'USER';

            await requireAdmin(
                mockRequest as AuthRequest,
                mockResponse as Response,
                nextFunction
            );

            expect(mockResponse.status).toHaveBeenCalledWith(403);
            expect(mockResponse.json).toHaveBeenCalledWith({
                error: 'Acceso denegado - Se requiere rol de administrador',
            });
            expect(nextFunction).not.toHaveBeenCalled();
        });

        it('should allow admin users', async () => {
            mockRequest.userRole = 'ADMIN';

            await requireAdmin(
                mockRequest as AuthRequest,
                mockResponse as Response,
                nextFunction
            );

            expect(nextFunction).toHaveBeenCalled();
            expect(mockResponse.status).not.toHaveBeenCalled();
        });

        it('should reject when role is undefined', async () => {
            mockRequest.userRole = undefined;

            await requireAdmin(
                mockRequest as AuthRequest,
                mockResponse as Response,
                nextFunction
            );

            expect(mockResponse.status).toHaveBeenCalledWith(403);
            expect(nextFunction).not.toHaveBeenCalled();
        });
    });
});
