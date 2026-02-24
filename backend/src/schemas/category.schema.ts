import { z } from 'zod';

export const createCategorySchema = z.object({
    nombre: z.string().min(1, 'El nombre es requerido'),
    descripcion: z.string().optional(),
    color: z.string().min(1, 'El color es requerido'),
});

export const updateCategorySchema = z.object({
    nombre: z.string().min(1, 'El nombre es requerido').optional(),
    descripcion: z.string().optional(),
    color: z.string().min(1, 'El color es requerido').optional(),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
