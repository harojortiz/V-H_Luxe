import { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { createCategorySchema, updateCategorySchema } from '../schemas/category.schema';
import { getNextId } from '../lib/idGenerator';

export const categoriesController = {
    // GET /categories
    findAll: async (req: Request, res: Response) => {
        try {
            const categories = await prisma.category.findMany({
                orderBy: { nombre: 'asc' },
            });
            res.json(categories);
        } catch (error) {
            console.error('Error al obtener categorías:', error);
            res.status(500).json({ error: 'Error al obtener categorías' });
        }
    },

    // GET /categories/:id
    findOne: async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const category = await prisma.category.findUnique({
                where: { id },
                include: {
                    products: true,
                    sales: true,
                },
            });

            if (!category) {
                return res.status(404).json({ error: 'Categoría no encontrada' });
            }

            res.json(category);
        } catch (error) {
            console.error('Error al obtener categoría:', error);
            res.status(500).json({ error: 'Error al obtener categoría' });
        }
    },

    // POST /categories
    create: async (req: Request, res: Response) => {
        try {
            const validatedData = createCategorySchema.parse(req.body);

            // Generar ID consecutivo
            const id = await getNextId('category');

            const category = await prisma.category.create({
                data: {
                    ...validatedData,
                    id,
                },
            });

            res.status(201).json(category);
        } catch (error: any) {
            console.error('Error al crear categoría:', error);

            if (error.name === 'ZodError') {
                return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
            }

            res.status(500).json({ error: 'Error al crear categoría' });
        }
    },

    // PUT /categories/:id
    update: async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const validatedData = updateCategorySchema.parse(req.body);

            const category = await prisma.category.update({
                where: { id },
                data: validatedData,
            });

            res.json(category);
        } catch (error: any) {
            console.error('Error al actualizar categoría:', error);

            if (error.name === 'ZodError') {
                return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
            }

            if (error.code === 'P2025') {
                return res.status(404).json({ error: 'Categoría no encontrada' });
            }

            res.status(500).json({ error: 'Error al actualizar categoría' });
        }
    },

    // DELETE /categories/:id
    delete: async (req: Request, res: Response) => {
        try {
            const { id } = req.params;

            await prisma.category.delete({
                where: { id },
            });

            res.status(204).send();
        } catch (error: any) {
            console.error('Error al eliminar categoría:', error);

            if (error.code === 'P2025') {
                return res.status(404).json({ error: 'Categoría no encontrada' });
            }

            res.status(500).json({ error: 'Error al eliminar categoría' });
        }
    },
};
