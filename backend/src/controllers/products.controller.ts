import { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { createProductSchema, updateProductSchema } from '../schemas/product.schema';
import { parsePaginationParams, buildCursorPagination, createPaginatedResponse } from '../lib/pagination';
import { getNextId } from '../lib/idGenerator';

export const productsController = {
    // GET /products
    findAll: async (req: Request, res: Response) => {
        try {
            const { cursor, limit } = parsePaginationParams(req.query);

            // Parámetros de búsqueda
            const search = req.query.search as string | undefined;
            const categoriaId = req.query.categoriaId as string | undefined;
            const ordenPrecio = req.query.ordenPrecio as 'asc' | 'desc' | undefined;

            // Filtros Avanzados
            const minPrice = req.query.minPrice ? parseFloat(req.query.minPrice as string) : undefined;
            const maxPrice = req.query.maxPrice ? parseFloat(req.query.maxPrice as string) : undefined;
            const stockStatus = req.query.stockStatus as 'low' | 'out' | 'available' | undefined;
            const material = req.query.material as string | undefined;
            const stone = req.query.stone as string | undefined;

            // Construir filtros
            const where: any = {};

            if (search) {
                where.OR = [
                    { ref: { contains: search, mode: 'insensitive' } },
                    { nombre: { contains: search, mode: 'insensitive' } },
                ];
            }

            if (categoriaId && categoriaId !== 'todas') {
                where.categoriaId = categoriaId;
            }

            // Rango de Precios
            if (minPrice !== undefined || maxPrice !== undefined) {
                where.precioSugerido = {};
                if (minPrice !== undefined) where.precioSugerido.gte = minPrice;
                if (maxPrice !== undefined) where.precioSugerido.lte = maxPrice;
            }

            // Filtros de Joyería (Buscan en el nombre si no hay campos dedicados)
            if (material) {
                where.nombre = {
                    ...(where.nombre || {}),
                    contains: material,
                    mode: 'insensitive'
                };
            }

            if (stone) {
                where.nombre = {
                    ...(where.nombre || {}),
                    contains: stone,
                    mode: 'insensitive'
                };
            }

            // Estado de Stock
            if (stockStatus) {
                if (stockStatus === 'out') {
                    where.stock = 0;
                } else if (stockStatus === 'low') {
                    // Stock menor o igual al mínimo pero mayor que 0 (opcional, o incluye 0)
                    // Prisma no permite comparar columnas directamente en where básico sin raw query o extensiones, 
                    // pero asumiremos un valor fijo de 5 si no se puede comparar con stockMinimo dinámico fácilmente,
                    // O mejor, usaremos lte: 5 como regla general de "bajo stock" si no queremos complejidad.
                    // Sin embargo, para hacerlo bien:
                    where.stock = {
                        gt: 0,
                        lte: 5 // Hardcoded por simplicidad, o idealmente db.product.fields.stockMinimo
                    };
                } else if (stockStatus === 'available') {
                    where.stock = { gt: 0 };
                }
            }

            // Ordenamiento
            const orderBy: any[] = [];
            if (ordenPrecio) {
                orderBy.push({ precioSugerido: ordenPrecio });
            }
            orderBy.push({ createdAt: 'desc' });

            const products = await prisma.product.findMany({
                ...buildCursorPagination(cursor, limit),
                where,
                include: { category: true },
                orderBy,
            });

            res.json(createPaginatedResponse(products, limit));
        } catch (error) {
            console.error('Error al obtener productos:', error);
            res.status(500).json({ error: 'Error al obtener productos' });
        }
    },

    // GET /products/:id
    findOne: async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const product = await prisma.product.findUnique({
                where: { id },
                include: { category: true, sales: true },
            });

            if (!product) {
                return res.status(404).json({ error: 'Producto no encontrado' });
            }

            res.json(product);
        } catch (error) {
            console.error('Error al obtener producto:', error);
            res.status(500).json({ error: 'Error al obtener producto' });
        }
    },

    // POST /products
    create: async (req: Request, res: Response) => {
        try {
            const validatedData = createProductSchema.parse(req.body);

            // Generar ID consecutivo
            const id = await getNextId('product');

            const product = await prisma.product.create({
                data: {
                    ...validatedData,
                    id,
                },
                include: { category: true },
            });

            res.status(201).json(product);
        } catch (error: any) {
            console.error('Error al crear producto:', error);

            if (error.name === 'ZodError') {
                return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
            }

            if (error.code === 'P2002') {
                return res.status(409).json({ error: 'La referencia ya existe' });
            }

            if (error.code === 'P2003') {
                return res.status(400).json({ error: 'La categoría seleccionada no es válida' });
            }

            res.status(500).json({ error: 'Error al crear producto', message: error.message, stack: error.stack, details: error });
        }
    },

    // PUT /products/:id
    update: async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const validatedData = updateProductSchema.parse(req.body);

            const product = await prisma.product.update({
                where: { id },
                data: validatedData,
                include: { category: true },
            });

            res.json(product);
        } catch (error: any) {
            console.error('Error al actualizar producto:', error);

            if (error.name === 'ZodError') {
                return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
            }

            if (error.code === 'P2025') {
                return res.status(404).json({ error: 'Producto no encontrado' });
            }

            res.status(500).json({ error: 'Error al actualizar producto' });
        }
    },

    // DELETE /products/:id
    delete: async (req: Request, res: Response) => {
        try {
            const { id } = req.params;

            await prisma.product.delete({
                where: { id },
            });

            res.status(204).send();
        } catch (error: any) {
            console.error('Error al eliminar producto:', error);

            if (error.code === 'P2025') {
                return res.status(404).json({ error: 'Producto no encontrado' });
            }

            res.status(500).json({ error: 'Error al eliminar producto' });
        }
    },
};
