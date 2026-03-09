import { bulkInvoiceQueue } from '../services/bulk-invoice.service';
import prisma from '../lib/prisma';
import fs from 'fs';
import { invoiceService } from '../services/invoice.service';
import archiver from 'archiver';
import crypto from 'crypto';

// Mock crypto
jest.spyOn(crypto, 'randomUUID').mockReturnValue('test-job-id' as any);

// Mock dependencies
jest.mock('../lib/prisma', () => ({
    __esModule: true,
    default: {
        sale: {
            count: jest.fn(),
            findMany: jest.fn(),
            update: jest.fn(),
        },
    },
}));

jest.mock('../services/invoice.service', () => ({
    invoiceService: {
        generate: jest.fn(),
    },
}));

jest.mock('fs', () => ({
    ...jest.requireActual('fs'),
    existsSync: jest.fn(),
    mkdirSync: jest.fn(),
    createWriteStream: jest.fn(() => ({
        on: jest.fn((event, callback) => {
            if (event === 'close') {
                // Simulate stream closing safely later
                setTimeout(callback, 50);
            }
        }),
    })),
}));

jest.mock('archiver', () => {
    return jest.fn().mockImplementation(() => ({
        on: jest.fn(),
        pipe: jest.fn(),
        file: jest.fn(),
        finalize: jest.fn().mockResolvedValue(undefined),
    }));
});


describe('BulkInvoiceQueue Service', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('debe arrojar error NO_SALES_FOUND si el cliente no tiene ventas registradas', async () => {
        // Arrange
        (prisma.sale.count as jest.Mock).mockResolvedValue(0);

        // Act & Assert
        await expect(bulkInvoiceQueue.addJob('client-1')).rejects.toThrow('NO_SALES_FOUND');
        expect(prisma.sale.count).toHaveBeenCalledWith({ where: { clienteId: 'client-1' } });
    });

    it('debe crear un trabajo (job) y empezar a procesar si hay ventas', async () => {
        // Arrange
        (prisma.sale.count as jest.Mock).mockResolvedValue(2);
        (prisma.sale.findMany as jest.Mock).mockResolvedValue([
            {
                id: 'sale-1',
                clienteId: 'client-2',
                ref: 'REF1',
                neto: 100,
                iva19: 19,
                total: 119,
                fecha: new Date(),
                product: { nombre: 'Rolex Test' },
                customer: { name: 'Harold Ortiz' },
            },
            {
                id: 'sale-2',
                clienteId: 'client-2',
                ref: 'REF2',
                neto: 200,
                iva19: 38,
                total: 238,
                fecha: new Date(),
                product: { nombre: 'Rolex Test 2' },
                customer: { name: 'Harold Ortiz' },
            }
        ]);

        (fs.existsSync as jest.Mock).mockReturnValue(true); // Directorio existe
        (invoiceService.generate as jest.Mock).mockResolvedValue('factura_mock.pdf');

        // Act
        const jobId = await bulkInvoiceQueue.addJob('client-2');

        // Assert
        expect(jobId).toBe('test-job-id');

        const jobStatus = bulkInvoiceQueue.getJobStatus(jobId);
        // Podría estar pendiente o procesado dependiendo del event loop, pero podemos asegurar que existe
        expect(jobStatus).toBeDefined();
        expect(jobStatus?.total).toBe(2);
        expect(jobStatus?.clientId).toBe('client-2');

        // Esperar a que el proceso en background termine para no dejar promesas colgadas
        await new Promise(resolve => setTimeout(resolve, 100));

        const finalStatus = bulkInvoiceQueue.getJobStatus(jobId);
        expect(finalStatus?.status).toBe('completed');
        expect(finalStatus?.progress).toBe(2);
        expect(finalStatus?.downloadUrl).toMatch(/zips\/facturas_client-2_/);
    });

    it('debe retornar indefinido si el jobId no existe', () => {
        const jobStatus = bulkInvoiceQueue.getJobStatus('fake-job-id');
        expect(jobStatus).toBeUndefined();
    });
});
