import { z } from 'zod';

export const createProductSchema = z.object({
    ref: z.string().min(1, 'La referencia es requerida'),
    nombre: z.string().min(1, 'El nombre es requerido'),
    costoBase: z.number().positive('El costo base debe ser positivo'),
    precioSugerido: z.number().positive('El precio sugerido debe ser positivo'),
    categoriaId: z.string().min(1, 'La categoría es requerida'),
    imagen: z.string().optional(),
    stock: z.number().int('El stock debe ser entero').min(0, 'El stock no puede ser negativo').default(0),
    stockMinimo: z.number().int('El stock mínimo debe ser entero').min(0, 'El stock mínimo no puede ser negativo').default(5),
});

export const updateProductSchema = z.object({
    ref: z.string().min(1, 'La referencia es requerida').optional(),
    nombre: z.string().min(1, 'El nombre es requerido').optional(),
    costoBase: z.number().positive('El costo base debe ser positivo').optional(),
    precioSugerido: z.number().positive('El precio sugerido debe ser positivo').optional(),
    categoriaId: z.string().min(1, 'La categoría es requerida').optional(),
    imagen: z.string().optional(),
    stock: z.number().int().min(0).optional(),
    stockMinimo: z.number().int().min(0).optional(),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
