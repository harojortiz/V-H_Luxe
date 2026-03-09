import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../lib/prisma';
import { createUserSchema, updateUserSchema } from '../schemas/users.schema';
import { auditService } from '../services/audit.service';
import { AuthRequest } from '../middleware/auth.middleware';
import { getNextId } from '../lib/idGenerator';

export const usersController = {
    // GET /users
    findAll: async (req: Request, res: Response) => {
        try {
            const users = await prisma.user.findMany({
                select: {
                    id: true,
                    username: true,
                    email: true,
                    name: true,
                    role: true,
                    createdAt: true,
                },
                orderBy: { createdAt: 'desc' },
            });
            res.json(users);
        } catch (error) {
            console.error('Error al obtener usuarios:', error);
            res.status(500).json({ error: 'Error al obtener usuarios' });
        }
    },

    // POST /users
    create: async (req: Request, res: Response) => {
        try {
            const validatedData = createUserSchema.parse(req.body);

            // Generar username base
            const nameParts = validatedData.name.trim().toLowerCase().split(/\s+/);
            const firstName = nameParts[0];
            const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : '';

            const cleanString = (str: string) => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

            let baseUsername = cleanString(`${firstName.charAt(0)}${lastName}`);
            if (baseUsername.length < 3) baseUsername = cleanString(firstName);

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

            // Verificar email si existe
            if (validatedData.email) {
                const existingEmail = await prisma.user.findFirst({
                    where: { email: validatedData.email },
                });
                if (existingEmail) {
                    return res.status(409).json({ error: 'El email ya está registrado' });
                }
            }

            const hashedPassword = await bcrypt.hash(validatedData.password, 10);

            const id = await getNextId('user');

            const user = await prisma.user.create({
                data: {
                    id,
                    username,
                    email: validatedData.email || null,
                    password: hashedPassword,
                    name: validatedData.name,
                    role: validatedData.role,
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

            // Log de auditoría
            await auditService.logAction({
                userId: (req as AuthRequest).userId,
                action: 'CREATE_USER',
                entity: 'User',
                entityId: user.id,
                details: { username: user.username, role: user.role },
                req,
            });

            res.status(201).json(user);
        } catch (error: any) {
            console.error('Error al crear usuario:', error);
            if (error.name === 'ZodError') {
                return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
            }
            res.status(500).json({ error: 'Error al crear usuario' });
        }
    },

    // PUT /users/:id
    update: async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const validatedData = updateUserSchema.parse(req.body);

            // Verificar si el usuario existe
            const existingUser = await prisma.user.findUnique({
                where: { id },
            });

            if (!existingUser) {
                return res.status(404).json({ error: 'Usuario no encontrado' });
            }

            // Verificar email si se está actualizando
            if (validatedData.email) {
                const emailUser = await prisma.user.findFirst({
                    where: {
                        email: validatedData.email,
                        id: { not: id }
                    },
                });
                if (emailUser) {
                    return res.status(409).json({ error: 'El email ya está en uso por otro usuario' });
                }
            }

            const updateData: any = {
                name: validatedData.name,
                email: validatedData.email || null,
                role: validatedData.role,
            };

            if (validatedData.password) {
                updateData.password = await bcrypt.hash(validatedData.password, 10);
            }

            const user = await prisma.user.update({
                where: { id },
                data: updateData,
                select: {
                    id: true,
                    username: true,
                    email: true,
                    name: true,
                    role: true,
                    createdAt: true,
                },
            });

            // Log de auditoría
            await auditService.logAction({
                userId: (req as AuthRequest).userId,
                action: 'UPDATE_USER',
                entity: 'User',
                entityId: id,
                details: updateData,
                req,
            });

            res.json(user);
        } catch (error: any) {
            console.error('Error al actualizar usuario:', error);
            if (error.name === 'ZodError') {
                return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
            }
            res.status(500).json({ error: 'Error al actualizar usuario' });
        }
    },

    // DELETE /users/:id
    delete: async (req: Request, res: Response) => {
        try {
            const { id } = req.params;

            // Evitar que el admin se elimine a sí mismo (opcional pero recomendado)
            // En este caso req.userId no está disponible directamente aquí a menos que extendamos Request
            // Pero podemos asumir que el frontend manejará esa validación o agregarla aquí si extendemos AuthRequest

            await prisma.user.delete({
                where: { id },
            });

            // Log de auditoría
            await auditService.logAction({
                userId: (req as AuthRequest).userId,
                action: 'DELETE_USER',
                entity: 'User',
                entityId: id,
                req,
            });

            res.json({ message: 'Usuario eliminado exitosamente' });
        } catch (error) {
            console.error('Error al eliminar usuario:', error);
            res.status(500).json({ error: 'Error al eliminar usuario' });
        }
    },
};
