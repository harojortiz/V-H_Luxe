import prisma from './prisma';

/**
 * Genera el siguiente ID consecutivo para una tabla dada.
 * Formato: 0001, 0002, ..., 9999, 10000...
 */
export async function getNextId(modelName: string, idField: string = 'id'): Promise<string> {
    const model = (prisma as any)[modelName];
    if (!model) {
        throw new Error(`Modelo ${modelName} no encontrado en Prisma`);
    }

    const lastRecord = await model.findFirst({
        orderBy: { [idField]: 'desc' },
        select: { [idField]: true },
    });

    if (!lastRecord) {
        return '0001';
    }

    const lastIdStr = lastRecord[idField];
    const lastIdNum = parseInt(lastIdStr, 10);

    if (isNaN(lastIdNum)) {
        // Fallback si el ID no es numérico
        return (lastIdStr + '_1');
    }

    const nextId = lastIdNum + 1;
    return nextId.toString().padStart(4, '0');
}
