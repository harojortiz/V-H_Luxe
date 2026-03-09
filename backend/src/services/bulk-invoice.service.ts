import archiver from 'archiver';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import prisma from '../lib/prisma';
import { invoiceService } from './invoice.service';

export interface JobData {
    id: string;
    clientId: string;
    status: 'pending' | 'processing' | 'completed' | 'failed';
    progress: number;
    total: number;
    downloadUrl?: string;
    error?: string;
}

class BulkInvoiceQueue {
    private jobs: Map<string, JobData> = new Map();

    public async addJob(clientId: string): Promise<string> {
        const jobId = crypto.randomUUID();

        // Find sales count
        const count = await prisma.sale.count({
            where: { clienteId: clientId }
        });

        if (count === 0) {
            throw new Error('NO_SALES_FOUND');
        }

        this.jobs.set(jobId, {
            id: jobId,
            clientId,
            status: 'pending',
            progress: 0,
            total: count
        });

        // Start processing in background (fire and forget)
        this.processJob(jobId, clientId).catch(error => {
            console.error(`Error processing job ${jobId}:`, error);
        });

        return jobId;
    }

    public getJobStatus(jobId: string): JobData | undefined {
        return this.jobs.get(jobId);
    }

    private async processJob(jobId: string, clientId: string) {
        const job = this.jobs.get(jobId)!;
        job.status = 'processing';

        try {
            const sales = await prisma.sale.findMany({
                where: { clienteId: clientId },
                include: { customer: true, product: true }
            });

            // Ensure zips directory exists
            const zipDir = path.join(__dirname, '../../uploads/zips');
            if (!fs.existsSync(zipDir)) {
                fs.mkdirSync(zipDir, { recursive: true });
            }

            const zipFilename = `facturas_${clientId}_${Date.now()}.zip`;
            const zipPath = path.join(zipDir, zipFilename);
            const output = fs.createWriteStream(zipPath);
            const archive = archiver('zip', { zlib: { level: 9 } });

            // Listen for all archive data to be written
            output.on('close', () => {
                job.status = 'completed';
                job.downloadUrl = `zips/${zipFilename}`; // relative path for downloading
            });

            archive.on('error', (err) => {
                throw err;
            });

            archive.pipe(output);

            for (const sale of sales) {
                // Generate or find existing invoice
                let pdfPath = '';
                if (sale.invoiceUrl) {
                    const existingPath = path.join(__dirname, '../../uploads', sale.invoiceUrl);
                    if (fs.existsSync(existingPath)) {
                        pdfPath = existingPath;
                    }
                }

                if (!pdfPath) {
                    const newInvoice = await invoiceService.generate({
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

                    // Update DB
                    await prisma.sale.update({
                        where: { id: sale.id },
                        data: { invoiceUrl: newInvoice }
                    });

                    pdfPath = path.join(__dirname, '../../uploads', newInvoice);
                }

                if (fs.existsSync(pdfPath)) {
                    const safeName = (str: string) => str.replace(/[^a-z0-9]/gi, '_').replace(/__+/g, '_').trim();
                    const ref = sale.ref || sale.id.slice(0, 8).toUpperCase();
                    archive.file(pdfPath, { name: `factura_${ref}_${safeName(sale.customer.name)}.pdf` });
                }

                job.progress++;
            }

            await archive.finalize();

        } catch (error: any) {
            job.status = 'failed';
            job.error = error.message;
        }
    }
}

export const bulkInvoiceQueue = new BulkInvoiceQueue();
