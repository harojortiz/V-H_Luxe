import { z } from 'zod';

const estadoVentaEnum = z.enum(['PAGADA', 'PARCIAL', 'DEUDA']);

export const createSaleSchema = z.object({
    modeloId: z.string().min(1, 'El modelo es requerido'),
    ref: z.string().optional(),
    modelo: z.string().optional(),
    neto: z.number(),
    iva19: z.number(),
    total: z.number().positive('El total debe ser positivo'),
    cuota1: z.number().default(0),
    cuota2: z.number().default(0),
    deuda: z.number(),
    venta: z.number().positive('La venta debe ser positiva'),
    ganancias: z.number(),
    clienteId: z.string().min(1, 'El cliente es requerido'),
    fecha: z.string().or(z.date()).optional(),
    estado: estadoVentaEnum,
    notas: z.string().optional(),
    costoBase: z.number().optional(),
    categoriaId: z.string().min(1, 'La categoría es requerida'),
});

export const updateSaleSchema = z.object({
    modeloId: z.string().min(1, 'El modelo es requerido').optional(),
    ref: z.string().optional(),
    modelo: z.string().optional(),
    neto: z.number().optional(),
    iva19: z.number().optional(),
    total: z.number().positive('El total debe ser positivo').optional(),
    cuota1: z.number().optional(),
    cuota2: z.number().optional(),
    deuda: z.number().optional(),
    venta: z.number().positive('La venta debe ser positiva').optional(),
    ganancias: z.number().optional(),
    clienteId: z.string().min(1, 'El cliente es requerido').optional(),
    fecha: z.string().or(z.date()).optional(),
    estado: estadoVentaEnum.optional(),
    notas: z.string().optional(),
    costoBase: z.number().optional(),
    categoriaId: z.string().min(1, 'La categoría es requerida').optional(),
});

export type CreateSaleInput = z.infer<typeof createSaleSchema>;
export type UpdateSaleInput = z.infer<typeof updateSaleSchema>;
