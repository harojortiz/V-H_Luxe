import { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { createSaleSchema, updateSaleSchema } from '../schemas/sale.schema';
import { invoiceService } from '../services/invoice.service';
import { parsePaginationParams, buildCursorPagination, createPaginatedResponse } from '../lib/pagination';
import { bulkInvoiceQueue } from '../services/bulk-invoice.service';
import path from 'path';
import fs from 'fs';
import { getNextId } from '../lib/idGenerator';

export const salesController = {
    // GET /sales
    findAll: async (req: Request, res: Response) => {
        try {
            const { cursor, limit } = parsePaginationParams(req.query);

            // Parámetros de búsqueda
            const search = req.query.search as string | undefined;
            const fechaDesde = req.query.fechaDesde as string | undefined;
            const fechaHasta = req.query.fechaHasta as string | undefined;
            const categoriaId = req.query.categoriaId as string | undefined;
            const estado = req.query.estado as string | undefined;
            const minAmount = req.query.minAmount ? parseFloat(req.query.minAmount as string) : undefined;
            const maxAmount = req.query.maxAmount ? parseFloat(req.query.maxAmount as string) : undefined;
            const clienteId = req.query.clienteId as string | undefined;
            const paymentMethod = req.query.paymentMethod as string | undefined;

            // Construir filtros
            const where: any = {};

            if (search) {
                where.OR = [
                    { ref: { contains: search, mode: 'insensitive' } },
                    { modelo: { contains: search, mode: 'insensitive' } },
                    { customer: { name: { contains: search, mode: 'insensitive' } } },
                    { product: { nombre: { contains: search, mode: 'insensitive' } } },
                ];
            }

            if (fechaDesde || fechaHasta) {
                where.fecha = {};
                if (fechaDesde) where.fecha.gte = new Date(fechaDesde);
                if (fechaHasta) where.fecha.lte = new Date(fechaHasta);
            }

            if (categoriaId) where.categoriaId = categoriaId;
            if (estado && estado !== 'todos') where.estado = estado;
            if (clienteId) where.clienteId = clienteId;

            // Rango de Montos
            if (minAmount !== undefined || maxAmount !== undefined) {
                where.total = {};
                if (minAmount !== undefined) where.total.gte = minAmount;
                if (maxAmount !== undefined) where.total.lte = maxAmount;
            }

            // Método de Pago
            if (paymentMethod && paymentMethod !== 'todos') {
                where.payments = {
                    some: {
                        metodo: paymentMethod
                    }
                };
            }

            const sales = await prisma.sale.findMany({
                ...buildCursorPagination(cursor, limit),
                where,
                include: {
                    customer: true,
                    product: true,
                    category: true,
                },
                orderBy: { fecha: 'desc' },
            });

            res.json(createPaginatedResponse(sales, limit));
        } catch (error) {
            console.error('Error al obtener ventas:', error);
            res.status(500).json({ error: 'Error al obtener ventas' });
        }
    },

    // GET /sales/:id
    findOne: async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const sale = await prisma.sale.findUnique({
                where: { id },
                include: {
                    customer: true,
                    product: true,
                    category: true,
                },
            });

            if (!sale) {
                return res.status(404).json({ error: 'Venta no encontrada' });
            }

            res.json(sale);
        } catch (error) {
            console.error('Error al obtener venta:', error);
            res.status(500).json({ error: 'Error al obtener venta' });
        }
    },

    // POST /sales
    create: async (req: Request, res: Response) => {
        try {
            const validatedData = createSaleSchema.parse(req.body);

            // Usar transacción para asegurar integridad del stock
            const sale = await prisma.$transaction(async (tx) => {
                console.log('Iniciando transacción de venta...');
                // 1. Verificar stock disponible
                const product = await tx.product.findUnique({
                    where: { id: validatedData.modeloId },
                });

                if (!product) {
                    console.error('Producto no encontrado:', validatedData.modeloId);
                    throw new Error('PRODUCT_NOT_FOUND');
                }

                if (product.stock <= 0) {
                    console.error('Sin stock para producto:', product.nombre);
                    throw new Error('NO_STOCK');
                }

                console.log('Stock disponible, procediendo a crear venta...');

                // 2. Crear la venta
                const id = await getNextId('sale');
                const newSale = await tx.sale.create({
                    data: {
                        ...validatedData,
                        id,
                        fecha: validatedData.fecha ? new Date(validatedData.fecha) : new Date(),
                    },
                    include: {
                        customer: true,
                        product: true,
                        category: true,
                    },
                });

                console.log('Venta creada en transacción:', newSale.id);

                // 3. Descontar stock
                await tx.product.update({
                    where: { id: validatedData.modeloId },
                    data: { stock: { decrement: 1 } },
                });

                console.log('Stock descontado.');

                return newSale;
            });

            // --- Generar Factura ---
            if (sale) {
                try {
                    const invoicePath = await invoiceService.generate({
                        saleId: sale.id,
                        customerName: sale.customer.name,
                        customerDoc: sale.customer.documento || undefined,
                        customerPhone: sale.customer.phone || undefined,
                        customerEmail: sale.customer.email || undefined,
                        date: sale.fecha,
                        items: [{
                            description: sale.product.nombre,
                            quantity: 1, // Por ahora asumimos 1 unidad por venta
                            unitPrice: sale.neto,
                            total: sale.neto // Neto sin impuestos por item
                        }],
                        subtotal: sale.neto, // Subtotal de la venta
                        tax: sale.iva19,
                        total: sale.total,
                        notes: sale.notas || undefined
                    });

                    // Actualizar URL de factura en la venta
                    await prisma.sale.update({
                        where: { id: sale.id },
                        data: { invoiceUrl: invoicePath }
                    });

                    // Asignar al objeto de respuesta
                    sale.invoiceUrl = invoicePath;

                } catch (pdfError) {
                    console.error('Error generando factura PDF:', pdfError);
                    // No fallamos la venta si falla el PDF, solo logueamos
                }
            }

            res.status(201).json(sale);
        } catch (error: any) {
            console.error('Error al crear venta:', error);

            if (error.name === 'ZodError') {
                return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
            }

            if (error.message === 'NO_STOCK') {
                return res.status(409).json({ error: 'No hay stock disponible para este producto' });
            }

            if (error.message === 'PRODUCT_NOT_FOUND') {
                return res.status(404).json({ error: 'Producto no encontrado' });
            }

            if (error.code === 'P2003') {
                return res.status(400).json({ error: 'Cliente o categoría no válidos' });
            }

            res.status(500).json({ error: 'Error al crear venta' });
        }
    },

    // PUT /sales/:id
    update: async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const validatedData = updateSaleSchema.parse(req.body);

            const updateData: any = { ...validatedData };
            if (validatedData.fecha) {
                updateData.fecha = new Date(validatedData.fecha);
            }

            const sale = await prisma.sale.update({
                where: { id },
                data: updateData,
                include: {
                    customer: true,
                    product: true,
                    category: true,
                },
            });

            res.json(sale);
        } catch (error: any) {
            console.error('Error al actualizar venta:', error);

            if (error.name === 'ZodError') {
                return res.status(400).json({ error: 'Datos inválidos', details: error.errors });
            }

            if (error.code === 'P2025') {
                return res.status(404).json({ error: 'Venta no encontrada' });
            }

            res.status(500).json({ error: 'Error al actualizar venta' });
        }
    },

    // DELETE /sales/:id
    delete: async (req: Request, res: Response) => {
        try {
            const { id } = req.params;

            await prisma.sale.delete({
                where: { id },
            });

            res.status(204).send();
        } catch (error: any) {
            console.error('Error al eliminar venta:', error);

            if (error.code === 'P2025') {
                return res.status(404).json({ error: 'Venta no encontrada' });
            }

            res.status(500).json({ error: 'Error al eliminar venta' });
        }
    },

    // GET /sales/:id/invoice
    getInvoice: async (req: Request, res: Response) => {
        try {
            const { id } = req.params;
            const sale = await prisma.sale.findUnique({
                where: { id },
                include: {
                    customer: true,
                    product: true,
                }
            });

            if (!sale) {
                return res.status(404).json({ error: 'Venta no encontrada' });
            }

            // Nombre legible para el archivo descargado: ref_venta-nombre_cliente
            const safeName = (str: string) => str.replace(/[^a-z0-9]/gi, '_').replace(/__+/g, '_').trim();
            const ref = sale.ref || id.slice(0, 8).toUpperCase();
            const cliente = safeName(sale.customer.name);
            const invoiceFilename = `factura_${ref}_${cliente}.pdf`;

            // Si ya existe la factura en disco, servirla directamente
            if (sale.invoiceUrl) {
                const filePath = path.join(__dirname, '../../uploads', sale.invoiceUrl);
                if (fs.existsSync(filePath)) {
                    return res.download(filePath, invoiceFilename);
                }
            }

            // Si no existe, regenerar la factura en el momento
            console.log(`Regenerando factura para venta ${id}...`);
            const invoicePath = await invoiceService.generate({
                saleId: sale.id,
                customerName: sale.customer.name,
                customerDoc: sale.customer.documento || undefined,
                customerPhone: sale.customer.phone || undefined,
                customerEmail: sale.customer.email || undefined,
                date: sale.fecha,
                items: [{
                    description: sale.product.nombre,
                    quantity: 1,
                    unitPrice: sale.neto,
                    total: sale.neto
                }],
                subtotal: sale.neto,
                tax: sale.iva19,
                total: sale.total,
                notes: sale.notas || undefined
            });

            // Guardar la URL en la base de datos
            await prisma.sale.update({
                where: { id },
                data: { invoiceUrl: invoicePath }
            });

            const newFilePath = path.join(__dirname, '../../uploads', invoicePath);
            return res.download(newFilePath, invoiceFilename);

        } catch (error) {
            console.error('Error al descargar factura:', error);
            res.status(500).json({ error: 'Error al generar o descargar la factura' });
        }
    },

    // POST /sales/bulk-invoices
    handleBulkInvoices: async (req: Request, res: Response) => {
        try {
            const { clienteId } = req.body;

            if (!clienteId) {
                return res.status(400).json({ error: 'Falta el clienteId' });
            }

            const jobId = await bulkInvoiceQueue.addJob(clienteId);
            res.status(202).json({
                message: 'Procesamiento de facturas iniciado en segundo plano',
                jobId
            });

        } catch (error: any) {
            if (error.message === 'NO_SALES_FOUND') {
                return res.status(404).json({ error: 'El cliente no tiene ventas registradas' });
            }
            console.error('Error al iniciar el bulk download:', error);
            res.status(500).json({ error: 'Error al procesar facturas masivas' });
        }
    },

    // GET /sales/bulk-invoices/status/:jobId
    getBulkJobStatus: async (req: Request, res: Response) => {
        try {
            const { jobId } = req.params;
            const job = bulkInvoiceQueue.getJobStatus(jobId);

            if (!job) {
                return res.status(404).json({ error: 'Trabajo no encontrado' });
            }

            res.json(job);
        } catch (error) {
            console.error('Error al obtener el estado del trabajo:', error);
            res.status(500).json({ error: 'Error al obtener el estado del trabajo' });
        }
    },

    // GET /sales/bulk-invoices/download/:filename
    downloadBulkZip: async (req: Request, res: Response) => {
        try {
            const { filename } = req.params;
            const filePath = path.join(__dirname, '../../uploads/zips', filename);

            if (!fs.existsSync(filePath)) {
                return res.status(404).json({ error: 'El archivo ZIP no existe o ya expiró' });
            }

            res.download(filePath, filename);
        } catch (error) {
            console.error('Error al descargar ZIP:', error);
            res.status(500).json({ error: 'Error al descargar el archivo' });
        }
    }
};
