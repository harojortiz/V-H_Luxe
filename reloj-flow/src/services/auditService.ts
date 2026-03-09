import api from '../lib/api';

export interface AuditLog {
    id: string;
    userId: string;
    userName: string;
    action: string;
    entity: string;
    entityId: string;
    details?: any;
    ip?: string;
    userAgent?: string;
    createdAt: string;
}

export interface AuditResponse {
    data: AuditLog[];
    pagination: {
        total: number;
        limit: number;
        offset: number;
    }
}

export const auditService = {
    getAll: async (params?: { action?: string; entity?: string; limit?: number; offset?: number }) => {
        const response = await api.get<AuditResponse>('/audit', { params });
        return response.data;
    }
};
