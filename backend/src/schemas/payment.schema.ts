import { z } from 'zod';

export const createPaymentSchema = z.object({
    saleId: z.string().uuid(),
    monto: z.number().positive('El monto debe ser mayor a 0'),
    fecha: z.string().datetime().optional(),
    metodo: z.enum(['Efectivo', 'Transferencia', 'Tarjeta', 'Otro']),
    notas: z.string().optional(),
});

export const updatePaymentSchema = createPaymentSchema.partial().omit({ saleId: true });
