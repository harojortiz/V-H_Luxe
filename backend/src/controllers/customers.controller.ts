import { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { createCustomerSchema, updateCustomerSchema } from '../schemas/customer.schema';
import { parsePaginationParams, buildCursorPagination, createPaginatedResponse } from '../lib/pagination';
import { getNextId } from '../lib/idGenerator';

export const customersController = {
    // GET /customers/findAll
    findAll: async (req: Request, res: Response) => {
        try {
            const { cursor, limit } = parsePaginationParams(req.query);

            // Parámetros de búsqueda y filtros
            const search = req.query.search as string | undefined;
            const fechaDesde = req.query.fechaDesde as string | undefined;
            const fechaHasta = req.query.fechaHasta as string | undefined;

            // Construir filtros
            const where: any = {};

            if (search) {
                where.OR = [
                    { name: { contains: search, mode: 'insensitive' } },
                    { phone: { contains: search, mode: 'insensitive' } },
                    { documento: { contains: search, mode: 'insensitive' } },
                    { email: { contains: search, mode: 'insensitive' } },
                ];
            }

            if (fechaDesde || fechaHasta) {
                where.createdAt = {};
                if (fechaDesde) where.createdAt.gte = new Date(fechaDesde);
                if (fechaHasta) where.createdAt.lte = new Date(fechaHasta);
            }

            const customers = await prisma.customer.findMany({
                take: limit + 1,
                ...(cursor && {
                    skip: 1,
                    cursor: { customer_id: cursor },
                }),
                where,
                orderBy: { createdAt: 'desc' },
            });

            // Crear respuesta paginada manualmente para customer_id
            const hasMore = customers.length > limit;
            const items = hasMore ? customers.slice(0, limit) : customers;
            const nextCursor = hasMore ? items[items.length - 1].customer_id : null;

            res.json({
                data: items,
                pagination: { nextCursor, hasMore },
            });
        } catch (error) {
            console.error('Error al obtener clientes:', error);
            res.status(500).json({ error: 'Error al obtener clientes' });
        }
    },

    // GET /customers/:id
    findOne: async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const customer = await prisma.customer.findUnique({
                where: { customer_id: id },
                include: { sales: true },
            });

            if (!customer) {
                return res.status(404).json({ error: 'Cliente no encontrado' });
            }

            res.json(customer);
        } catch (error) {
            console.error('Error al obtener cliente:', error);
            res.status(500).json({ error: 'Error al obtener cliente' });
        }
    },

    // POST /customers
    create: async (req: Request, res: Response) => {
        try {
            const validatedData = createCustomerSchema.parse(req.body);

            // Generar ID consecutivo
            const customer_id = await getNextId('customer', 'customer_id');

            const customer = await prisma.customer.create({
                data: {
                    ...validatedData,
                    customer_id,
                },
            });

            res.status(201).json(customer);
        } catch (error: any) {
            console.error('Error al crear cliente:', error);

            if (error.name === 'ZodError') {
                return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
            }

            if (error.code === 'P2002') {
                return res.status(409).json({ error: 'El documento ya está registrado' });
            }

            res.status(500).json({ error: 'Error al crear cliente' });
        }
    },

    // PUT /customers/:id
    update: async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const validatedData = updateCustomerSchema.parse(req.body);

            const customer = await prisma.customer.update({
                where: { customer_id: id },
                data: validatedData,
            });

            res.json(customer);
        } catch (error: any) {
            console.error('Error al actualizar cliente:', error);

            if (error.name === 'ZodError') {
                return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
            }

            if (error.code === 'P2025') {
                return res.status(404).json({ error: 'Cliente no encontrado' });
            }

            res.status(500).json({ error: 'Error al actualizar cliente' });
        }
    },

    // DELETE /customers/:id
    delete: async (req: Request, res: Response) => {
        try {
            const { id } = req.params;

            await prisma.customer.delete({
                where: { customer_id: id },
            });

            res.status(204).send();
        } catch (error: any) {
            console.error('Error al eliminar cliente:', error);

            if (error.code === 'P2025') {
                return res.status(404).json({ error: 'Cliente no encontrado' });
            }

            res.status(500).json({ error: 'Error al eliminar cliente' });
        }
    },
};
