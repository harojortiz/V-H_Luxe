import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma';
import { registerSchema, loginSchema, updateProfileSchema, changePasswordSchema } from '../schemas/auth.schema';
import { AuthRequest } from '../middleware/auth.middleware';
import crypto from 'crypto';
import { auditService } from '../services/audit.service';
import { config } from '../config/env';
import logger from '../lib/logger';
import { getNextId } from '../lib/idGenerator';

const JWT_SECRET = config.jwtSecret;
const JWT_EXPIRES_IN = config.jwtExpiresIn;

export const authController = {
    // POST /auth/register
    register: async (req: Request, res: Response) => {
        try {
            const validatedData = registerSchema.parse(req.body);

            // Verificar si el email ya existe (si se proporcionó)
            if (validatedData.email) {
                const existingEmail = await prisma.user.findFirst({
                    where: { email: validatedData.email },
                });

                if (existingEmail) {
                    return res.status(409).json({ error: 'El email ya está registrado' });
                }
            }

            // Generar username base
            const nameParts = validatedData.name.trim().toLowerCase().split(/\s+/);
            const firstName = nameParts[0];
            const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';

            // Limpiar caracteres especiales
            const cleanString = (str: string) => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

            let baseUsername = cleanString(`${firstName.charAt(0)}${lastName}`);
            if (baseUsername.length < 3) baseUsername = cleanString(firstName); // Fallback si es muy corto

            // Verificar unicidad y generar username final
            let username = baseUsername;
            let counter = 1;

            while (true) {
                const existingUser = await prisma.user.findUnique({
                    where: { username },
                });

                if (!existingUser) break;

                username = `${baseUsername}${counter}`;
                counter++;
            }

            // Hash de la contraseña
            const hashedPassword = await bcrypt.hash(validatedData.password, 10);

            // Crear usuario
            const userId = await getNextId('user');
            const user = await prisma.user.create({
                data: {
                    id: userId,
                    username,
                    email: validatedData.email,
                    password: hashedPassword,
                    name: validatedData.name,
                    role: validatedData.role || 'USER',
                },
                select: {
                    id: true,
                    username: true,
                    email: true,
                    name: true,
                    role: true,
                    createdAt: true,
                },
            });

            // Generar token JWT
            const token = jwt.sign(
                {
                    userId: user.id,
                    username: user.username,
                    email: user.email,
                    role: user.role,
                },
                JWT_SECRET,
                { expiresIn: JWT_EXPIRES_IN } as jwt.SignOptions
            );
            // Generar refresh token
            const refreshTokenValue = crypto.randomBytes(40).toString('hex');
            const refreshTokenExpiresAt = new Date();
            refreshTokenExpiresAt.setDate(refreshTokenExpiresAt.getDate() + 30); // 30 days
            const refreshTokenId = await getNextId('refreshToken');
            await prisma.refreshToken.create({
                data: {
                    id: refreshTokenId,
                    token: refreshTokenValue,
                    userId: user.id,
                    expiresAt: refreshTokenExpiresAt,
                },
            });

            // Log de auditoría
            await auditService.logAction({
                userId: user.id,
                action: 'REGISTER',
                entity: 'User',
                entityId: user.id,
                details: { username: user.username, role: user.role },
                req,
            });

            // Establecer cookies httpOnly (más seguro que localStorage)
            res.cookie('accessToken', token, {
                httpOnly: true,
                secure: config.nodeEnv === 'production', // Solo HTTPS en producción
                sameSite: 'lax',
                maxAge: 7 * 24 * 60 * 60 * 1000 // 7 días
            });

            res.cookie('refreshToken', refreshTokenValue, {
                httpOnly: true,
                secure: config.nodeEnv === 'production',
                sameSite: 'lax',
                maxAge: 30 * 24 * 60 * 60 * 1000 // 30 días
            });

            res.status(201).json({
                user,
                message: `Usuario creado exitosamente. Tu usuario de acceso es: ${username}`
            });
        } catch (error: any) {
            console.error('Error al registrar usuario:', error);

            if (error.name === 'ZodError') {
                return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
            }

            res.status(500).json({ error: 'Error al registrar usuario' });
        }
    },

    // POST /auth/login
    login: async (req: Request, res: Response) => {
        try {
            const validatedData = loginSchema.parse(req.body);

            // Buscar usuario por username (insensible a mayúsculas/minúsculas)
            console.log('--- LOGIN ATTEMPT ---');
            console.log('Username received:', `"${validatedData.username}"`);
            logger.debug(`Intento de login para usuario: "${validatedData.username}"`);
            const user = await prisma.user.findFirst({
                where: {
                    username: {
                        equals: validatedData.username,
                        mode: 'insensitive'
                    }
                },
            });

            if (!user) {
                console.log('User not found in DB');
                return res.status(401).json({ error: 'Credenciales inválidas' });
            }

            console.log('User found:', user.username);

            // Verificar contraseña
            const isPasswordValid = await bcrypt.compare(validatedData.password, user.password);
            console.log('Password valid:', isPasswordValid);

            if (!isPasswordValid) {
                return res.status(401).json({ error: 'Credenciales inválidas' });
            }

            // Generar token JWT
            const token = jwt.sign(
                {
                    userId: user.id,
                    username: user.username,
                    email: user.email,
                    role: user.role,
                },
                JWT_SECRET,
                { expiresIn: JWT_EXPIRES_IN } as jwt.SignOptions
            );
            // Generar refresh token
            const refreshTokenValue = crypto.randomBytes(40).toString('hex');
            const refreshTokenExpiresAt = new Date();
            refreshTokenExpiresAt.setDate(refreshTokenExpiresAt.getDate() + 30);
            const refreshTokenId = await getNextId('refreshToken');
            await prisma.refreshToken.create({
                data: {
                    id: refreshTokenId,
                    token: refreshTokenValue,
                    userId: user.id,
                    expiresAt: refreshTokenExpiresAt,
                },
            });

            // Log de auditoría
            await auditService.logAction({
                userId: user.id,
                action: 'LOGIN',
                entity: 'User',
                entityId: user.id,
                details: { username: user.username },
                req,
            });

            // Establecer cookies httpOnly
            res.cookie('accessToken', token, {
                httpOnly: true,
                secure: config.nodeEnv === 'production',
                sameSite: 'lax',
                maxAge: 7 * 24 * 60 * 60 * 1000
            });

            res.cookie('refreshToken', refreshTokenValue, {
                httpOnly: true,
                secure: config.nodeEnv === 'production',
                sameSite: 'lax',
                maxAge: 30 * 24 * 60 * 60 * 1000
            });

            res.json({
                user: {
                    id: user.id,
                    username: user.username,
                    email: user.email,
                    name: user.name,
                    role: user.role,
                    createdAt: user.createdAt,
                },
            });
        } catch (error: any) {
            console.error('Error al iniciar sesión:', String(error));

            if (error.name === 'ZodError') {
                return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
            }

            res.status(500).json({ error: 'Error al iniciar sesión' });
        }
    },

    // POST /auth/logout
    logout: async (req: Request, res: Response) => {
        try {
            // Limpiar cookies httpOnly
            res.clearCookie('accessToken', {
                httpOnly: true,
                secure: config.nodeEnv === 'production',
                sameSite: 'lax'
            });

            res.clearCookie('refreshToken', {
                httpOnly: true,
                secure: config.nodeEnv === 'production',
                sameSite: 'lax'
            });

            res.json({ message: 'Sesión cerrada exitosamente' });
        } catch (error: any) {
            console.error('Error al cerrar sesión:', error);
            res.status(500).json({ error: 'Error al cerrar sesión' });
        }
    },

    // GET /auth/me
    me: async (req: AuthRequest, res: Response) => {
        try {
            const user = await prisma.user.findUnique({
                where: { id: req.userId },
                select: {
                    id: true,
                    username: true,
                    email: true,
                    name: true,
                    role: true,
                    createdAt: true,
                },
            });

            if (!user) {
                return res.status(404).json({ error: 'Usuario no encontrado' });
            }

            res.json(user);
        } catch (error) {
            console.error('Error al obtener usuario:', error);
            res.status(500).json({ error: 'Error al obtener usuario' });
        }
    },

    // PUT /auth/profile
    updateProfile: async (req: AuthRequest, res: Response) => {
        try {
            const validatedData = updateProfileSchema.parse(req.body);

            // Verificar si el email ya existe en otro usuario (si se está cambiando)
            if (validatedData.email) {
                const existingUser = await prisma.user.findFirst({
                    where: {
                        email: validatedData.email,
                        id: { not: req.userId }, // Excluir al usuario actual
                    },
                });

                if (existingUser) {
                    return res.status(409).json({ error: 'El email ya está en uso por otro usuario' });
                }
            }

            const updatedUser = await prisma.user.update({
                where: { id: req.userId },
                data: {
                    name: validatedData.name,
                    email: validatedData.email || null,
                },
                select: {
                    id: true,
                    username: true,
                    email: true,
                    name: true,
                    role: true,
                    createdAt: true,
                },
            });

            res.json(updatedUser);
        } catch (error: any) {
            console.error('Error al actualizar perfil:', error);
            if (error.name === 'ZodError') {
                return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
            }
            res.status(500).json({ error: 'Error al actualizar perfil' });
        }
    },

    // PUT /auth/change-password
    changePassword: async (req: AuthRequest, res: Response) => {
        try {
            const validatedData = changePasswordSchema.parse(req.body);

            const user = await prisma.user.findUnique({
                where: { id: req.userId },
            });

            if (!user) {
                return res.status(404).json({ error: 'Usuario no encontrado' });
            }

            // Verificar contraseña actual
            const isPasswordValid = await bcrypt.compare(validatedData.currentPassword, user.password);

            if (!isPasswordValid) {
                return res.status(401).json({ error: 'La contraseña actual es incorrecta' });
            }

            // Hash de nueva contraseña
            const hashedPassword = await bcrypt.hash(validatedData.newPassword, 10);

            await prisma.user.update({
                where: { id: req.userId },
                data: { password: hashedPassword },
            });

            // Log de auditoría
            await auditService.logAction({
                userId: req.userId,
                action: 'CHANGE_PASSWORD',
                entity: 'User',
                entityId: req.userId,
                req,
            });

            res.json({ message: 'Contraseña actualizada exitosamente' });
        } catch (error: any) {
            console.error('Error al cambiar contraseña:', error);
            if (error.name === 'ZodError') {
                return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
            }
            res.status(500).json({ error: 'Error al cambiar contraseña' });
        }
    },
    // POST /auth/refresh-token
    refreshToken: async (req: Request, res: Response) => {
        try {
            // Obtener refreshToken de cookies
            const refreshToken = req.cookies?.refreshToken;

            if (!refreshToken) {
                return res.status(401).json({ error: 'Refresh token no proporcionado' });
            }

            const storedToken = await prisma.refreshToken.findUnique({
                where: { token: refreshToken },
                include: { user: true },
            });

            if (!storedToken || storedToken.revoked || storedToken.expiresAt < new Date()) {
                // Si el token es inválido o expiró, limpiar las cookies
                res.clearCookie('accessToken');
                res.clearCookie('refreshToken');
                return res.status(401).json({ error: 'Sesión expirada o inválida' });
            }

            // Generar nuevo JWT
            const user = storedToken.user;
            const token = jwt.sign(
                {
                    userId: user.id,
                    username: user.username,
                    email: user.email,
                    role: user.role,
                },
                JWT_SECRET,
                { expiresIn: JWT_EXPIRES_IN } as jwt.SignOptions
            );

            // Opcionalmente rotar el refresh token para mayor seguridad
            const newRefreshTokenValue = crypto.randomBytes(40).toString('hex');
            const newExpiresAt = new Date();
            newExpiresAt.setDate(newExpiresAt.getDate() + 30);

            // Marcar el anterior como revocado
            await prisma.refreshToken.update({
                where: { token: refreshToken },
                data: { revoked: true },
            });

            // Crear el nuevo
            const newRefreshTokenId = await getNextId('refreshToken');
            await prisma.refreshToken.create({
                data: {
                    id: newRefreshTokenId,
                    token: newRefreshTokenValue,
                    userId: user.id,
                    expiresAt: newExpiresAt,
                },
            });

            // Establecer nuevas cookies
            res.cookie('accessToken', token, {
                httpOnly: true,
                secure: config.nodeEnv === 'production',
                sameSite: 'lax',
                maxAge: 7 * 24 * 60 * 60 * 1000
            });

            res.cookie('refreshToken', newRefreshTokenValue, {
                httpOnly: true,
                secure: config.nodeEnv === 'production',
                sameSite: 'lax',
                maxAge: 30 * 24 * 60 * 60 * 1000
            });

            return res.json({ message: 'Token refrescado correctamente' });
        } catch (error: any) {
            console.error('Error refreshing token:', error);
            return res.status(500).json({ error: 'Error al refrescar sesión' });
        }
    },
};
