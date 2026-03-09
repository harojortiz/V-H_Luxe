import apiClient from "@/lib/api";
import { SaleFromApi } from "@/types";
import JSZip from "jszip";

export interface CreateSaleData {
    modeloId: string;
    ref?: string;
    modelo?: string;
    neto: number;
    iva19: number;
    total: number;
    cuota1?: number;
    cuota2?: number;
    deuda: number;
    venta: number;
    ganancias: number;
    clienteId: string;
    fecha: Date;
    estado: string;
    notas?: string;
    costoBase?: number;
    categoriaId: string;
}

export interface PaginationParams {
    cursor?: string;
    limit?: number;
}

export interface PaginatedResponse<T> {
    data: T[];
    pagination: {
        nextCursor: string | null;
        hasMore: boolean;
        total?: number;
    };
}

export interface SaleFilterParams extends PaginationParams {
    search?: string;
    fechaDesde?: string;
    fechaHasta?: string;
    categoriaId?: string;
    estado?: string;
    minAmount?: number;
    maxAmount?: number;
    clienteId?: string;
    paymentMethod?: string;
}

export const obtenerSales = async (params?: SaleFilterParams): Promise<PaginatedResponse<SaleFromApi>> => {
    const { data } = await apiClient.get(`/sales`, { params });
    // Handle both paginated and non-paginated responses for backward compatibility
    if (Array.isArray(data)) {
        return {
            data,
            pagination: { nextCursor: null, hasMore: false }
        };
    }
    return data;
}

export const crearSale = async (sale: CreateSaleData): Promise<SaleFromApi> => {
    const { data } = await apiClient.post(`/sales`, sale);
    return data;
}

export const actualizarSale = async (id: string, sale: Partial<CreateSaleData>): Promise<SaleFromApi> => {
    const { data } = await apiClient.put(`/sales/${id}`, sale);
    return data;
}

export const eliminarSale = async (id: string): Promise<void> => {
    await apiClient.delete(`/sales/${id}`);
}

export const downloadInvoice = async (id: string): Promise<void> => {
    const API_URL = import.meta.env.VITE_API_URL || '/api';
    const url = `${API_URL}/sales/${id}/invoice`;
    // Abrir directamente — el Content-Disposition: attachment del backend
    // le dice al navegador que debe descargar el archivo (no abrirlo)
    window.open(url, '_blank');
}

export const downloadInvoicesZip = async (salesIds: string[], monthName: string): Promise<void> => {
    const API_URL = import.meta.env.VITE_API_URL || '/api';
    const zip = new JSZip();

    // Obtenemos todos los PDFs en paralelo o secuencial
    // Haremos secuencial para no sobrecargar el servidor
    for (const id of salesIds) {
        try {
            const response = await apiClient.get(`/sales/${id}/invoice`, { responseType: 'blob' });
            // Add the blob to the zip
            zip.file(`factura_${id}.pdf`, response.data);
        } catch (error) {
            console.error(`Error downloading invoice ${id}`, error);
        }
    }

    // Generar el archivo zip
    const content = await zip.generateAsync({ type: 'blob' });

    // Descargar el archivo
    const url = URL.createObjectURL(content);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Facturas_${monthName}.zip`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

export const startBulkInvoices = async (clienteId: string): Promise<string> => {
    const { data } = await apiClient.post('/sales/bulk-invoices', { clienteId });
    return data.jobId;
}

export const getBulkJobStatus = async (jobId: string) => {
    const { data } = await apiClient.get(`/sales/bulk-invoices/status/${jobId}`);
    return data;
}

export const getServerBulkZipUrl = (filename: string) => {
    const API_URL = import.meta.env.VITE_API_URL || '/api';
    return `${API_URL}/sales/bulk-invoices/download/${filename}`;
}
