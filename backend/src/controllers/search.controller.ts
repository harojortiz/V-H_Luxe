import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import prisma from '../lib/prisma';

export const searchController = {
    // GET /search?q=query
    searchGlobal: async (req: AuthRequest, res: Response) => {
        try {
            const query = req.query.q as string;

            if (!query || query.length < 2) {
                return res.json({
                    products: [],
                    customers: [],
                    sales: []
                });
            }

            const searchQuery = query.trim();

            const [products, customers, sales] = await Promise.all([
                // Buscar productos por nombre o referencia
                prisma.product.findMany({
                    where: {
                        OR: [
                            { id: { contains: searchQuery, mode: 'insensitive' } },
                            { nombre: { contains: searchQuery, mode: 'insensitive' } },
                            { ref: { contains: searchQuery, mode: 'insensitive' } }
                        ]
                    },
                    take: 5,
                    select: {
                        id: true,
                        nombre: true,
                        ref: true,
                        precioSugerido: true,
                        category: { select: { nombre: true } }
                    }
                }),

                // Buscar clientes por nombre, teléfono o documento
                prisma.customer.findMany({
                    where: {
                        OR: [
                            { customer_id: { contains: searchQuery, mode: 'insensitive' } },
                            { name: { contains: searchQuery, mode: 'insensitive' } },
                            { phone: { contains: searchQuery, mode: 'insensitive' } },
                            { documento: { contains: searchQuery, mode: 'insensitive' } }
                        ]
                    },
                    take: 5,
                    select: {
                        customer_id: true,
                        name: true,
                        phone: true,
                        documento: true
                    }
                }),

                // Buscar ventas por modelo (nombre del producto) o referencia
                prisma.sale.findMany({
                    where: {
                        OR: [
                            { id: { contains: searchQuery, mode: 'insensitive' } },
                            { modelo: { contains: searchQuery, mode: 'insensitive' } },
                            { ref: { contains: searchQuery, mode: 'insensitive' } }
                        ]
                    },
                    take: 5,
                    orderBy: { fecha: 'desc' },
                    select: {
                        id: true,
                        modelo: true,
                        total: true,
                        fecha: true,
                        customer: { select: { name: true } }
                    }
                })
            ]);

            res.json({
                products: products.map(p => ({
                    id: p.id,
                    title: p.nombre,
                    subtitle: `${p.category.nombre} • $${p.precioSugerido}`,
                    type: 'product',
                    url: `/productos` // Podría ser específico si hubiera vista de detalle
                })),
                customers: customers.map(c => ({
                    id: c.customer_id,
                    title: c.name,
                    subtitle: c.phone || c.documento || 'Sin contacto',
                    type: 'customer',
                    url: `/clientes`
                })),
                sales: sales.map(s => ({
                    id: s.id,
                    title: `Venta: ${s.modelo}`,
                    subtitle: `${s.customer.name} • $${s.total}`,
                    type: 'sale',
                    url: `/ventas`
                }))
            });

        } catch (error) {
            console.error('Error en búsqueda global:', error);
            res.status(500).json({ error: 'Error al realizar la búsqueda' });
        }
    }
};
