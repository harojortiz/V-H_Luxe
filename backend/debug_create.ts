import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function testCreateSale() {
    try {
        console.log('--- Iniciando Prueba de Creación de Venta ---');

        // 1. Obtener un cliente y un producto para la prueba
        const customer = await prisma.customer.findFirst();
        const product = await prisma.product.findFirst({
            where: { stock: { gt: 0 } }
        });
        const category = await prisma.category.findFirst();

        if (!customer || !product || !category) {
            console.error('Faltan datos base (cliente, producto con stock, o categoría)');
            return;
        }

        console.log(`Usando Cliente: ${customer.name}, Producto: ${product.nombre}, Stock actual: ${product.stock}`);

        // 2. Ejecutar transacción idéntica al controlador
        const result = await prisma.$transaction(async (tx) => {
            console.log('Dentro de transacción...');

            // Check stock again inside tx
            const p = await tx.product.findUnique({ where: { id: product.id } });
            if (!p || p.stock <= 0) throw new Error('NO_STOCK_IN_TX');

            const sale = await tx.sale.create({
                data: {
                    modeloId: product.id,
                    clienteId: customer.customer_id,
                    categoriaId: category.id,
                    total: 100000,
                    neto: 80000,
                    iva19: 19000,
                    deuda: 100000,
                    venta: 100000,
                    ganancias: 20000,
                    estado: 'PENDIENTE',
                    fecha: new Date(),
                    invoiceUrl: null // Explicitly null to start
                }
            });

            console.log('Venta creada en memoria:', sale.id);

            await tx.product.update({
                where: { id: product.id },
                data: { stock: { decrement: 1 } }
            });

            return sale;
        });

        console.log('--- Transacción Exitosa ---');
        console.log('Venta ID:', result.id);

    } catch (error) {
        console.error('--- Error en Transacción ---');
        console.error(error);
    } finally {
        await prisma.$disconnect();
    }
}

testCreateSale();
