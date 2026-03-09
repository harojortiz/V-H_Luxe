import { Request } from 'express';
import prisma from '../lib/prisma';
import { getNextId } from '../lib/idGenerator';

interface LogActionParams {
    userId?: string;
    action: string;
    entity: string;
    entityId?: string;
    details?: any;
    req?: Request;
}

export const auditService = {
    logAction: async ({ userId, action, entity, entityId, details, req }: LogActionParams) => {
        try {
            const ipAddress = req?.ip || req?.socket?.remoteAddress || null;
            const id = await getNextId('auditLog');

            await prisma.auditLog.create({
                data: {
                    id,
                    userId,
                    action,
                    entity,
                    entityId,
                    details: details ? JSON.parse(JSON.stringify(details)) : null,
                    ipAddress,
                },
            });
        } catch (error) {
            console.error('Error al crear log de auditoría:', error);
            // No lanzamos el error para no interrumpir la operación principal
        }
    },
};
