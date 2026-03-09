import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import prisma from '../lib/prisma';

export const auditController = {
    // GET /audit - Obtener logs de auditoría
    findAll: async (req: AuthRequest, res: Response) => {
        try {
            const { limit = '50', offset = '0', action, entity } = req.query;

            const where: any = {};
            if (action) where.action = action as string;
            if (entity) where.entity = entity as string;

            const logs = await prisma.auditLog.findMany({
                where,
                take: parseInt(limit as string),
                skip: parseInt(offset as string),
                orderBy: { createdAt: 'desc' },
            });

            // Obtener nombres de usuarios para los logs
            const logsWithUsers = await Promise.all(logs.map(async (log) => {
                if (!log.userId) return { ...log, userName: 'Sistema' };
                const user = await prisma.user.findUnique({
                    where: { id: log.userId },
                    select: { name: true }
                });
                return { ...log, userName: user?.name || 'Usuario desconocido' };
            }));

            const total = await prisma.auditLog.count({ where });

            res.json({
                data: logsWithUsers,
                pagination: {
                    total,
                    limit: parseInt(limit as string),
                    offset: parseInt(offset as string)
                }
            });
        } catch (error) {
            console.error('Error al obtener logs de auditoría:', error);
            res.status(500).json({ error: 'Error al obtener logs de auditoría' });
        }
    }
};
