import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import prisma from '../lib/prisma';

export const analyticsController = {
    // GET /analytics/dashboard - Datos consolidados del dashboard
    getDashboard: async (req: AuthRequest, res: Response) => {
        try {
            const now = new Date();
            const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

            // Ventas del día
            const todaySales = await prisma.sale.aggregate({
                where: {
                    createdAt: { gte: startOfDay }
                },
                _sum: { total: true },
                _count: true
            });

            // Ventas de la semana
            const weekSales = await prisma.sale.aggregate({
                where: {
                    createdAt: { gte: startOfWeek }
                },
                _sum: { total: true },
                _count: true
            });

            // Ventas del mes
            const monthSales = await prisma.sale.aggregate({
                where: {
                    createdAt: { gte: startOfMonth }
                },
                _sum: { total: true },
                _count: true
            });

            // Total de clientes
            const totalCustomers = await prisma.customer.count();

            // Total de productos
            const totalProducts = await prisma.product.count();

            // Productos con stock bajo (menos de 10)
            const lowStockProducts = await prisma.product.count({
                where: { stock: { lt: 10 } }
            });

            // Clientes recientes (últimos 5)
            const recentCustomers = await prisma.customer.findMany({
                take: 5,
                orderBy: { createdAt: 'desc' },
                select: {
                    customer_id: true,
                    name: true,
                    phone: true,
                    createdAt: true
                }
            });

            res.json({
                sales: {
                    today: {
                        total: todaySales._sum.total || 0,
                        count: todaySales._count
                    },
                    week: {
                        total: weekSales._sum.total || 0,
                        count: weekSales._count
                    },
                    month: {
                        total: monthSales._sum.total || 0,
                        count: monthSales._count
                    }
                },
                customers: {
                    total: totalCustomers,
                    recent: recentCustomers
                },
                products: {
                    total: totalProducts,
                    lowStock: lowStockProducts
                }
            });
        } catch (error: any) {
            console.error('Error al obtener datos del dashboard:', error);
            res.status(500).json({ error: 'Error al obtener datos del dashboard' });
        }
    },

    // GET /analytics/sales-trend - Tendencia de ventas (últimos 7 días)
    getSalesTrend: async (req: AuthRequest, res: Response) => {
        try {
            const days = 7;
            const salesByDay = [];

            for (let i = days - 1; i >= 0; i--) {
                const date = new Date();
                date.setDate(date.getDate() - i);
                const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
                const endOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);

                const daySales = await prisma.sale.aggregate({
                    where: {
                        createdAt: {
                            gte: startOfDay,
                            lt: endOfDay
                        }
                    },
                    _sum: { total: true },
                    _count: true
                });

                salesByDay.push({
                    date: startOfDay.toISOString().split('T')[0],
                    total: daySales._sum.total || 0,
                    count: daySales._count
                });
            }

            res.json(salesByDay);
        } catch (error: any) {
            console.error('Error al obtener tendencia de ventas:', error);
            res.status(500).json({ error: 'Error al obtener tendencia de ventas' });
        }
    },

    // GET /analytics/top-products - Productos más vendidos
    getTopProducts: async (req: AuthRequest, res: Response) => {
        try {
            const limit = parseInt(req.query.limit as string) || 5;

            // Agrupar ventas por producto (modeloId)
            const topProducts = await prisma.sale.groupBy({
                by: ['modeloId'],
                _sum: {
                    total: true
                },
                _count: {
                    modeloId: true
                },
                orderBy: {
                    _sum: {
                        total: 'desc'
                    }
                },
                take: limit
            });

            // Obtener detalles de los productos
            const productsWithDetails = await Promise.all(
                topProducts.map(async (item) => {
                    const product = await prisma.product.findUnique({
                        where: { id: item.modeloId },
                        select: {
                            id: true,
                            nombre: true,
                            precioSugerido: true,
                            category: {
                                select: { nombre: true }
                            }
                        }
                    });

                    if (!product) return null;

                    return {
                        id: product.id,
                        name: product.nombre,
                        price: product.precioSugerido,
                        category: product.category,
                        totalSold: item._count.modeloId,
                        revenue: item._sum.total || 0
                    };
                })
            );

            res.json(productsWithDetails.filter(p => p !== null));
        } catch (error: any) {
            console.error('Error al obtener productos más vendidos:', error);
            res.status(500).json({ error: 'Error al obtener productos más vendidos' });
        }
    },

    // GET /analytics/sales-by-category - Ventas por categoría
    getSalesByCategory: async (req: AuthRequest, res: Response) => {
        try {
            // Agrupar ventas por categoría
            const salesByCategory = await prisma.sale.groupBy({
                by: ['categoriaId'],
                _sum: {
                    total: true
                },
                _count: {
                    categoriaId: true
                }
            });

            // Obtener nombres de categorías
            const categoriesWithDetails = await Promise.all(
                salesByCategory.map(async (item) => {
                    const category = await prisma.category.findUnique({
                        where: { id: item.categoriaId },
                        select: { nombre: true }
                    });

                    return {
                        name: category ? category.nombre : 'Sin Categoría',
                        value: item._sum.total || 0,
                        quantity: item._count.categoriaId
                    };
                })
            );

            res.json(categoriesWithDetails.sort((a, b) => b.value - a.value));
        } catch (error: any) {
            console.error('Error al obtener ventas por categoría:', error);
            res.status(500).json({ error: 'Error al obtener ventas por categoría' });
        }
    },

    // GET /analytics/summary - Resumen general completo
    getSummary: async (req: AuthRequest, res: Response) => {
        try {
            const now = new Date();
            const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
            const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

            // 1. Ventas del Mes Actual
            const currentMonth = await prisma.sale.aggregate({
                where: { createdAt: { gte: startOfMonth } },
                _sum: { total: true, ganancias: true },
                _count: true
            });

            // 2. Ventas del Mes Anterior (para comparativa)
            const lastMonth = await prisma.sale.aggregate({
                where: {
                    createdAt: {
                        gte: startOfLastMonth,
                        lte: endOfLastMonth
                    }
                },
                _sum: { total: true },
                _count: true
            });

            const variacion = lastMonth._sum.total
                ? ((currentMonth._sum.total || 0) - (lastMonth._sum.total || 0)) / (lastMonth._sum.total || 1) * 100
                : 0;

            // 3. Ventas de Hoy
            const todaySales = await prisma.sale.aggregate({
                where: { createdAt: { gte: startOfDay } },
                _sum: { total: true },
                _count: true
            });

            // 4. Totales Generales
            const totalCustomers = await prisma.customer.count();
            const lowStockProducts = await prisma.product.count({
                where: { stock: { lte: 10 } }
            });

            // 5. Tendencia de Ventas (últimos 7 días)
            const days = 7;
            const salesTrend = [];
            for (let i = days - 1; i >= 0; i--) {
                const date = new Date();
                date.setDate(date.getDate() - i);
                const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
                const dayEnd = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);

                const dayData = await prisma.sale.aggregate({
                    where: {
                        createdAt: {
                            gte: dayStart,
                            lt: dayEnd
                        }
                    },
                    _sum: { total: true },
                    _count: true
                });

                salesTrend.push({
                    mes: dayStart.toISOString().split('T')[0], // Usamos 'mes' porque así lo espera el frontend gráfico
                    total: dayData._sum.total || 0,
                    cantidad: dayData._count
                });
            }

            // Construir respuesta completa
            res.json({
                ventas: {
                    hoy: {
                        total: todaySales._sum.total || 0,
                        cantidad: todaySales._count
                    }
                },
                clientes: {
                    total: totalCustomers
                },
                productos: {
                    stockBajo: lowStockProducts
                },
                mesActual: {
                    ingresos: currentMonth._sum.total || 0,
                    ganancias: currentMonth._sum.ganancias || 0,
                    ventas: currentMonth._count
                },
                comparativa: {
                    variacionPorcentual: Math.round(variacion * 10) / 10
                },
                tendenciaVentas: salesTrend
            });
        } catch (error: any) {
            console.error('Error al obtener resumen:', error);
            res.status(500).json({ error: 'Error al obtener resumen' });
        }
    },

    // GET /analytics/sales-by-month - Ventas por mes (método faltante)
    getSalesByMonth: async (req: AuthRequest, res: Response) => {
        try {
            const year = parseInt(req.query.year as string) || new Date().getFullYear();
            const salesByMonth = [];

            for (let month = 0; month < 12; month++) {
                const startDate = new Date(year, month, 1);
                const endDate = new Date(year, month + 1, 0);

                const monthData = await prisma.sale.aggregate({
                    where: {
                        createdAt: {
                            gte: startDate,
                            lte: endDate
                        }
                    },
                    _sum: { total: true, ganancias: true },
                    _count: true
                });

                salesByMonth.push({
                    month: `${year}-${String(month + 1).padStart(2, '0')}`,
                    total: monthData._sum?.total || 0,
                    ganancias: monthData._sum?.ganancias || 0,
                    ventas: monthData._count
                });
            }

            res.json(salesByMonth);
        } catch (error: any) {
            console.error('Error al obtener ventas por mes:', error);
            res.status(500).json({ error: 'Error al obtener ventas por mes' });
        }
    },

    // GET /analytics/top-customers - Top clientes (método faltante)
    getTopCustomers: async (req: AuthRequest, res: Response) => {
        try {
            const limit = parseInt(req.query.limit as string) || 10;

            const customers = await prisma.customer.findMany({
                include: {
                    sales: {
                        select: {
                            total: true
                        }
                    }
                }
            });

            const customersWithTotals = customers.map(customer => ({
                id: customer.customer_id,
                name: customer.name,
                phone: customer.phone,
                totalCompras: customer.sales.reduce((sum, sale) => sum + sale.total, 0),
                cantidadCompras: customer.sales.length
            })).sort((a, b) => b.totalCompras - a.totalCompras).slice(0, limit);

            res.json(customersWithTotals);
        } catch (error: any) {
            console.error('Error al obtener top clientes:', error);
            res.status(500).json({ error: 'Error al obtener top clientes' });
        }
    },

    // GET /analytics/low-stock - Productos con stock bajo (método faltante)
    getLowStockProducts: async (req: AuthRequest, res: Response) => {
        try {
            const threshold = parseInt(req.query.threshold as string) || 10;

            const lowStockProducts = await prisma.product.findMany({
                where: {
                    stock: {
                        lte: threshold
                    }
                },
                select: {
                    id: true,
                    nombre: true,
                    stock: true,
                    precioSugerido: true,
                    category: {
                        select: {
                            nombre: true
                        }
                    }
                },
                orderBy: {
                    stock: 'asc'
                }
            });

            res.json(lowStockProducts);
        } catch (error: any) {
            console.error('Error al obtener productos con stock bajo:', error);
            res.status(500).json({ error: 'Error al obtener productos con stock bajo' });
        }
    }
};
