import { z } from 'zod';

export const createCustomerSchema = z.object({
    name: z.string().min(1, 'El nombre es requerido'),
    phone: z.string().optional(),
    documento: z.string().optional(),
    email: z.string().email('Email inválido').optional().or(z.literal('')),
    direccion: z.string().optional(),
});

export const updateCustomerSchema = z.object({
    name: z.string().min(1, 'El nombre es requerido').optional(),
    phone: z.string().optional(),
    documento: z.string().optional(),
    email: z.string().email('Email inválido').optional().or(z.literal('')),
    direccion: z.string().optional(),
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
