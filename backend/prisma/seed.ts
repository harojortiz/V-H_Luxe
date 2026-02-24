import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Seeding database...');

    // Crear usuario administrador
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await prisma.user.upsert({
        where: { username: 'admin' },
        update: {},
        create: {
            username: 'admin',
            email: 'admin@relojflow.com',
            password: hashedPassword,
            name: 'Administrador',
            role: 'ADMIN',
        },
    });

    console.log('✅ Usuario administrador creado');

    // Crear categorías iniciales
    const categorias = [
        {
            id: 'relojes',
            nombre: 'Relojes',
            descripcion: 'Relojes de lujo y accesorios',
            color: 'hsl(var(--primary))',
        },
        {
            id: 'joyas',
            nombre: 'Joyas',
            descripcion: 'Anillos, collares, pulseras',
            color: 'hsl(var(--accent))',
        },
        {
            id: 'otros',
            nombre: 'Otros',
            descripcion: 'Otros productos',
            color: 'hsl(var(--secondary))',
        },
    ];

    for (const categoria of categorias) {
        await prisma.category.upsert({
            where: { id: categoria.id },
            update: {},
            create: categoria,
        });
    }

    console.log('✅ Categorías creadas');

    // Crear algunos clientes de ejemplo
    const cliente1 = await prisma.customer.upsert({
        where: { documento: '1234567890' },
        update: {},
        create: {
            name: 'Juan Pérez',
            phone: '+57 300 123 4567',
            documento: '1234567890',
            email: 'juan.perez@example.com',
            direccion: 'Calle 123 #45-67, Bogotá',
        },
    });

    const cliente2 = await prisma.customer.upsert({
        where: { documento: '0987654321' },
        update: {},
        create: {
            name: 'María García',
            phone: '+57 310 987 6543',
            documento: '0987654321',
            email: 'maria.garcia@example.com',
            direccion: 'Carrera 45 #12-34, Medellín',
        },
    });

    console.log('✅ Clientes de ejemplo creados');

    // Crear algunos productos de ejemplo
    const producto1 = await prisma.product.upsert({
        where: { ref: 'RLX-001' },
        update: {},
        create: {
            ref: 'RLX-001',
            nombre: 'Rolex Submariner',
            costoBase: 5000000,
            precioSugerido: 8000000,
            categoriaId: 'relojes',
        },
    });

    const producto2 = await prisma.product.upsert({
        where: { ref: 'RLX-002' },
        update: {},
        create: {
            ref: 'RLX-002',
            nombre: 'Rolex Datejust',
            costoBase: 4500000,
            precioSugerido: 7500000,
            categoriaId: 'relojes',
        },
    });

    console.log('✅ Productos de ejemplo creados');

    // Crear una venta de ejemplo
    await prisma.sale.create({
        data: {
            modeloId: producto1.id,
            ref: producto1.ref,
            modelo: producto1.nombre,
            neto: 6722689,
            iva19: 1277311,
            total: 8000000,
            cuota1: 4000000,
            cuota2: 2000000,
            deuda: 2000000,
            venta: 8000000,
            ganancias: 3000000,
            clienteId: cliente1.customer_id,
            estado: 'PARCIAL',
            costoBase: 5000000,
            categoriaId: 'relojes',
            notas: 'Cliente prefiere pagar en cuotas',
        },
    });

    console.log('✅ Venta de ejemplo creada');
    console.log('🎉 Seeding completado exitosamente!');
}

main()
    .catch((e) => {
        console.error('❌ Error durante el seeding:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
