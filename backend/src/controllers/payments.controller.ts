import { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { createPaymentSchema, updatePaymentSchema } from '../schemas/payment.schema';
import { AuthRequest } from '../middleware/auth.middleware';
import { auditService } from '../services/audit.service';
import { getNextId } from '../lib/idGenerator';

export const paymentsController = {
    // GET /payments/sale/:saleId - Obtener pagos de una venta
    findBySale: async (req: Request, res: Response) => {
        try {
            const { saleId } = req.params;

            const payments = await prisma.payment.findMany({
                where: { saleId },
                orderBy: { fecha: 'desc' },
            });

            res.json(payments);
        } catch (error) {
            console.error('Error al obtener pagos:', error);
            res.status(500).json({ error: 'Error al obtener pagos' });
        }
    },

    // POST /payments - Crear pago y actualizar deuda
    create: async (req: AuthRequest, res: Response) => {
        try {
            const validatedData = createPaymentSchema.parse(req.body);

            // Obtener la venta
            const sale = await prisma.sale.findUnique({
                where: { id: validatedData.saleId },
                include: { payments: true },
            });

            if (!sale) {
                return res.status(404).json({ error: 'Venta no encontrada' });
            }

            // Calcular total pagado actual
            const totalPagado = sale.payments.reduce((sum, p) => sum + p.monto, 0);
            const nuevaDeuda = sale.total - totalPagado - validatedData.monto;

            // Validar que el pago no exceda la deuda
            if (nuevaDeuda < 0) {
                return res.status(400).json({
                    error: 'El monto del pago excede la deuda pendiente',
                    deudaActual: sale.total - totalPagado
                });
            }

            // Crear el pago
            const id = await getNextId('payment');
            const payment = await prisma.payment.create({
                data: {
                    id,
                    saleId: validatedData.saleId,
                    monto: validatedData.monto,
                    fecha: validatedData.fecha ? new Date(validatedData.fecha) : new Date(),
                    metodo: validatedData.metodo,
                    notas: validatedData.notas,
                },
            });

            // Actualizar deuda y estado de la venta
            const nuevoEstado = nuevaDeuda <= 0 ? 'PAGADA' : nuevaDeuda < sale.total ? 'PARCIAL' : 'DEUDA';

            await prisma.sale.update({
                where: { id: validatedData.saleId },
                data: {
                    deuda: nuevaDeuda,
                    estado: nuevoEstado,
                },
            });

            // Audit log
            await auditService.logAction({
                userId: req.userId,
                action: 'CREATE_PAYMENT',
                entity: 'Payment',
                entityId: payment.id,
                details: { saleId: validatedData.saleId, monto: validatedData.monto },
                req,
            });

            res.status(201).json(payment);
        } catch (error: any) {
            console.error('Error al crear pago:', error);
            if (error.name === 'ZodError') {
                return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
            }
            res.status(500).json({ error: 'Error al crear pago' });
        }
    },

    // PUT /payments/:id - Actualizar pago y recalcular deuda
    update: async (req: AuthRequest, res: Response) => {
        try {
            const { id } = req.params;
            const validatedData = updatePaymentSchema.parse(req.body);

            const payment = await prisma.payment.findUnique({
                where: { id },
                include: { sale: { include: { payments: true } } },
            });

            if (!payment) {
                return res.status(404).json({ error: 'Pago no encontrado' });
            }

            // Actualizar pago
            const updatedPayment = await prisma.payment.update({
                where: { id },
                data: {
                    monto: validatedData.monto,
                    fecha: validatedData.fecha ? new Date(validatedData.fecha) : undefined,
                    metodo: validatedData.metodo,
                    notas: validatedData.notas,
                },
            });

            // Recalcular deuda
            const payments = await prisma.payment.findMany({
                where: { saleId: payment.saleId },
            });
            const totalPagado = payments.reduce((sum, p) => sum + p.monto, 0);
            const nuevaDeuda = payment.sale.total - totalPagado;
            const nuevoEstado = nuevaDeuda <= 0 ? 'PAGADA' : nuevaDeuda < payment.sale.total ? 'PARCIAL' : 'DEUDA';

            await prisma.sale.update({
                where: { id: payment.saleId },
                data: {
                    deuda: nuevaDeuda,
                    estado: nuevoEstado,
                },
            });

            // Audit log
            await auditService.logAction({
                userId: req.userId,
                action: 'UPDATE_PAYMENT',
                entity: 'Payment',
                entityId: id,
                details: validatedData,
                req,
            });

            res.json(updatedPayment);
        } catch (error: any) {
            console.error('Error al actualizar pago:', error);
            if (error.name === 'ZodError') {
                return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
            }
            res.status(500).json({ error: 'Error al actualizar pago' });
        }
    },

    // DELETE /payments/:id - Eliminar pago y recalcular deuda
    delete: async (req: AuthRequest, res: Response) => {
        try {
            const { id } = req.params;

            const payment = await prisma.payment.findUnique({
                where: { id },
                include: { sale: { include: { payments: true } } },
            });

            if (!payment) {
                return res.status(404).json({ error: 'Pago no encontrado' });
            }

            // Eliminar pago
            await prisma.payment.delete({
                where: { id },
            });

            // Recalcular deuda
            const payments = await prisma.payment.findMany({
                where: { saleId: payment.saleId },
            });
            const totalPagado = payments.reduce((sum, p) => sum + p.monto, 0);
            const nuevaDeuda = payment.sale.total - totalPagado;
            const nuevoEstado = nuevaDeuda <= 0 ? 'PAGADA' : nuevaDeuda < payment.sale.total ? 'PARCIAL' : 'DEUDA';

            await prisma.sale.update({
                where: { id: payment.saleId },
                data: {
                    deuda: nuevaDeuda,
                    estado: nuevoEstado,
                },
            });

            // Audit log
            await auditService.logAction({
                userId: req.userId,
                action: 'DELETE_PAYMENT',
                entity: 'Payment',
                entityId: id,
                details: { saleId: payment.saleId },
                req,
            });

            res.json({ message: 'Pago eliminado exitosamente' });
        } catch (error) {
            console.error('Error al eliminar pago:', error);
            res.status(500).json({ error: 'Error al eliminar pago' });
        }
    },
};
