import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

interface InvoiceData {
    saleId: string;
    ref?: string;
    customerName: string;
    customerDoc?: string;
    customerPhone?: string;
    customerEmail?: string;
    date: Date;
    items: {
        description: string;
        quantity: number;
        unitPrice: number;
        total: number;
    }[];
    subtotal: number;
    tax: number;
    total: number;
    notes?: string;
}

export const invoiceService = {
    generate: async (data: InvoiceData): Promise<string> => {
        return new Promise((resolve, reject) => {
            try {
                // Ensure upload directory exists
                const uploadDir = path.join(__dirname, '../../uploads/invoices');
                if (!fs.existsSync(uploadDir)) {
                    fs.mkdirSync(uploadDir, { recursive: true });
                }

                const filename = `factura-${data.saleId}.pdf`;
                const filePath = path.join(uploadDir, filename);
                const stream = fs.createWriteStream(filePath);
                const doc = new PDFDocument({ margin: 50, size: 'A4' });

                doc.pipe(stream);

                // --- HEADER ---
                doc
                    .fontSize(20)
                    .text('V&H Store', { align: 'center' })
                    .fontSize(10)
                    .text('Luxury Timepieces', { align: 'center' })
                    .moveDown();

                // --- INVOICE INFO ---
                doc
                    .fontSize(12)
                    .text(`Factura de Venta`, { align: 'right' })
                    .text(`N°: ${data.saleId.slice(0, 8).toUpperCase()}`, { align: 'right' })
                    .text(`Fecha: ${new Date(data.date).toLocaleDateString('es-CO')}`, { align: 'right' })
                    .moveDown();

                // --- CUSTOMER INFO ---
                doc
                    .text(`Cliente: ${data.customerName}`)
                    .text(`Documento: ${data.customerDoc || 'N/A'}`);

                if (data.customerPhone) doc.text(`Teléfono: ${data.customerPhone}`);
                if (data.customerEmail) doc.text(`Email: ${data.customerEmail}`);

                doc.moveDown();

                // --- TABLE HEADER ---
                const tableTop = 250;
                const itemX = 50;
                const qtyX = 300;
                const priceX = 370;
                const totalX = 470;

                doc
                    .font('Helvetica-Bold')
                    .text('Descripción', itemX, tableTop)
                    .text('Cant', qtyX, tableTop)
                    .text('Precio Unit', priceX, tableTop)
                    .text('Total', totalX, tableTop);

                doc
                    .moveTo(50, tableTop + 15)
                    .lineTo(550, tableTop + 15)
                    .stroke();

                // --- ITEMS ---
                let y = tableTop + 25;
                doc.font('Helvetica');

                data.items.forEach(item => {
                    doc
                        .text(item.description, itemX, y)
                        .text(item.quantity.toString(), qtyX, y)
                        .text(`$${item.unitPrice.toLocaleString('es-CO')}`, priceX, y)
                        .text(`$${item.total.toLocaleString('es-CO')}`, totalX, y);
                    y += 20;
                });

                doc
                    .moveTo(50, y + 10)
                    .lineTo(550, y + 10)
                    .stroke();

                // --- TOTALS ---
                y += 20;
                const totalsX = 350;
                const valuesX = 470;

                doc.font('Helvetica-Bold');
                doc.text('Subtotal:', totalsX, y);
                doc.text(`$${data.subtotal.toLocaleString('es-CO')}`, valuesX, y, { align: 'left' });

                y += 15;
                doc.text('IVA (19%):', totalsX, y);
                doc.text(`$${data.tax.toLocaleString('es-CO')}`, valuesX, y, { align: 'left' });

                y += 15;
                doc.fontSize(14).text('Total:', totalsX, y);
                doc.text(`$${data.total.toLocaleString('es-CO')}`, valuesX, y, { align: 'left' });

                // --- FOOTER ---
                doc
                    .fontSize(10)
                    .font('Helvetica')
                    .text('Gracias por su compra.', 50, 700, { align: 'center', width: 500 });

                if (data.notes) {
                    doc.moveDown().text(`Notas: ${data.notes}`, { align: 'left' });
                }

                doc.end();

                stream.on('finish', () => {
                    // Return relative path for storage
                    resolve(`invoices/${filename}`);
                });

                stream.on('error', (err) => {
                    reject(err);
                });

            } catch (error) {
                reject(error);
            }
        });
    }
};
