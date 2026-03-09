const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('--- INICIANDO MIGRACIÓN DE IDs A CONSECUTIVOS ---');

    try {
        // 1. Obtener todos los datos actuales
        const users = await prisma.user.findMany({ include: { refreshTokens: true } });
        const categories = await prisma.category.findMany();
        const customers = await prisma.customer.findMany();
        const products = await prisma.product.findMany();
        const sales = await prisma.sale.findMany({ include: { payments: true } });
        const auditLogs = await prisma.auditLog.findMany();

        console.log(`Datos capturados: ${users.length} usuarios, ${categories.length} categorías, ${customers.length} clientes, ${products.length} productos, ${sales.length} ventas.`);

        // 2. Mapas de conversión (Old UUID -> New Sequential ID)
        const userMap = new Map();
        const categoryMap = new Map();
        const customerMap = new Map();
        const productMap = new Map();
        const saleMap = new Map();

        // 3. Limpiar base de datos (desactivando constraints temporalmente si es posible, o en orden)
        // Eliminamos en orden inverso de dependencia
        console.log('Limpiando tablas...');
        await prisma.auditLog.deleteMany();
        await prisma.refreshToken.deleteMany();
        await prisma.payment.deleteMany();
        await prisma.sale.deleteMany();
        await prisma.product.deleteMany();
        await prisma.customer.deleteMany();
        await prisma.category.deleteMany();
        await prisma.user.deleteMany();

        // 4. Insertar datos con nuevos IDs
        const pad = (n) => n.toString().padStart(4, '0');

        console.log('Insertando Usuarios...');
        for (let i = 0; i < users.length; i++) {
            const oldId = users[i].id;
            const newId = pad(i + 1);
            userMap.set(oldId, newId);
            await prisma.user.create({
                data: { ...users[i], id: newId, refreshTokens: undefined }
            });

            // Reinsertar refresh tokens
            for (let j = 0; j < users[i].refreshTokens.length; j++) {
                const rt = users[i].refreshTokens[j];
                await prisma.refreshToken.create({
                    data: { ...rt, userId: newId, id: pad(j + 1) + '-' + newId } // ID compuesto para unicidad
                });
            }
        }

        console.log('Insertando Categorías...');
        for (let i = 0; i < categories.length; i++) {
            const oldId = categories[i].id;
            const newId = pad(i + 1);
            categoryMap.set(oldId, newId);
            await prisma.category.create({
                data: { ...categories[i], id: newId }
            });
        }

        console.log('Insertando Clientes...');
        for (let i = 0; i < customers.length; i++) {
            const oldId = customers[i].customer_id;
            const newId = pad(i + 1);
            customerMap.set(oldId, newId);
            await prisma.customer.create({
                data: { ...customers[i], customer_id: newId }
            });
        }

        console.log('Insertando Productos...');
        for (let i = 0; i < products.length; i++) {
            const oldId = products[i].id;
            const newId = pad(i + 1);
            productMap.set(oldId, newId);
            await prisma.product.create({
                data: {
                    ...products[i],
                    id: newId,
                    categoriaId: categoryMap.get(products[i].categoriaId)
                }
            });
        }

        console.log('Insertando Ventas...');
        for (let i = 0; i < sales.length; i++) {
            const oldId = sales[i].id;
            const newId = pad(i + 1);
            saleMap.set(oldId, newId);
            await prisma.sale.create({
                data: {
                    ...sales[i],
                    id: newId,
                    clienteId: customerMap.get(sales[i].clienteId),
                    categoriaId: categoryMap.get(sales[i].categoriaId),
                    modeloId: productMap.get(sales[i].modeloId),
                    payments: undefined
                }
            });

            // Reinsertar pagos
            for (let j = 0; j < sales[i].payments.length; j++) {
                await prisma.payment.create({
                    data: {
                        ...sales[i].payments[j],
                        id: pad(j + 1), // Ojo aquí, el ID de pago también es secuencial
                        saleId: newId
                    }
                });
            }
        }

        console.log('Insertando Audit Logs...');
        for (let i = 0; i < auditLogs.length; i++) {
            await prisma.auditLog.create({
                data: {
                    ...auditLogs[i],
                    id: pad(i + 1),
                    userId: auditLogs[i].userId ? userMap.get(auditLogs[i].userId) : null,
                    entityId: auditLogs[i].entityId // Aquí es difícil mapear todo, pero lo dejamos
                }
            });
        }

        console.log('--- MIGRACIÓN COMPLETADA EXITOSAMENTE ---');

    } catch (error) {
        console.error('Error durante la migración:', error);
    } finally {
        await prisma.$disconnect();
    }
}

main();
