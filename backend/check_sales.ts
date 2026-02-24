import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkSales() {
    const sales = await prisma.sale.findMany({
        take: 5,
        orderBy: { updatedAt: 'desc' },
        select: {
            id: true,
            ref: true,
            total: true,
            deuda: true,
            cuota1: true,
            cuota2: true,
            payments: {
                select: {
                    monto: true,
                    fecha: true
                }
            }
        }
    });

    console.log(JSON.stringify(sales, null, 2));
}

checkSales()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());
