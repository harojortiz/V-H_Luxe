import { useState, useEffect } from "react";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Receipt, Loader2, DollarSign, DownloadCloud, ChevronRight, TrendingUp } from "lucide-react";

import { formatCOP, formatDate } from "@/lib/formatters";
import { downloadInvoice, startBulkInvoices, getBulkJobStatus, getServerBulkZipUrl } from "@/services/salesService";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Venta } from "@/types";

interface CustomerSalesSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    customerId: string;
    customerName: string;
}

export function CustomerSalesSheet({
    open,
    onOpenChange,
    customerId,
    customerName
}: CustomerSalesSheetProps) {
    const navigate = useNavigate();
    const { user } = useAuth();
    const isAdmin = user?.role === 'ADMIN';
    const [sales, setSales] = useState<Venta[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [downloadingInvoice, setDownloadingInvoice] = useState<string | null>(null);
    const [bulkStatus, setBulkStatus] = useState<{
        status: 'idle' | 'pending' | 'processing' | 'completed' | 'failed';
        progress: number;
        total: number;
        jobId?: string;
    }>({ status: 'idle', progress: 0, total: 0 });

    useEffect(() => {
        let active = true;
        if (open && customerId) {
            setIsLoading(true);
            // Extraemos solo las ventas de este cliente desde la API
            import("@/lib/api").then(({ default: apiClient }) => {
                apiClient.get(`/sales`, { params: { clienteId: customerId, limit: 100 } })
                    .then(res => {
                        if (!active) return;
                        const fetchedSales = (Array.isArray(res.data.data) ? res.data.data : res.data) as Venta[];
                        setSales(fetchedSales);
                    })
                    .catch(err => {
                        console.error("Error al obtener ventas del cliente", err);
                        if (active) toast.error("Error al cargar pedidos");
                    })
                    .finally(() => {
                        if (active) setIsLoading(false);
                    });
            });
        }
        return () => { active = false; };
    }, [open, customerId]);

    const handleDownloadInvoice = async (ventaId: string) => {
        setDownloadingInvoice(ventaId);
        try {
            await downloadInvoice(ventaId);
        } catch {
            toast.error("No se pudo descargar la factura");
        } finally {
            setDownloadingInvoice(null);
        }
    };

    const handleBulkDownload = async () => {
        if (sales.length === 0) return;

        try {
            setBulkStatus({ status: 'pending', progress: 0, total: sales.length });
            const jobId = await startBulkInvoices(customerId);
            setBulkStatus(prev => ({ ...prev, status: 'processing', jobId }));

            // Polling
            const interval = setInterval(async () => {
                try {
                    const status = await getBulkJobStatus(jobId);
                    setBulkStatus({
                        status: status.status,
                        progress: status.progress,
                        total: status.total,
                        jobId
                    });

                    if (status.status === 'completed') {
                        clearInterval(interval);
                        // Trigger actual download
                        const url = getServerBulkZipUrl(status.downloadUrl.split('/').pop());
                        window.open(url, '_blank');
                        toast.success("Descarga masiva iniciada");
                        setTimeout(() => setBulkStatus({ status: 'idle', progress: 0, total: 0 }), 3000);
                    } else if (status.status === 'failed') {
                        clearInterval(interval);
                        toast.error("Error al procesar el archivo ZIP");
                        setBulkStatus({ status: 'idle', progress: 0, total: 0 });
                    }
                } catch (err) {
                    clearInterval(interval);
                    setBulkStatus({ status: 'idle', progress: 0, total: 0 });
                }
            }, 1000);

        } catch (error) {
            console.error(error);
            toast.error("No se pudo iniciar la descarga masiva");
            setBulkStatus({ status: 'idle', progress: 0, total: 0 });
        }
    };

    const handleViewAllInMain = () => {
        onOpenChange(false);
        navigate(`/ventas?clienteId=${customerId}`);
    };

    const getStatusBadge = (estado: string) => {
        switch (estado) {
            case 'PAGADA': return <span className="badge-excellent">Pagada</span>;
            case 'PARCIAL': return <span className="badge-good">Parcial</span>;
            case 'DEUDA': return <span className="badge-warning">Deuda</span>;
            default: return <span className="badge-cancel">Cancelada</span>;
        }
    };

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent className="w-full max-w-md sm:max-w-xl md:w-[32rem] overflow-y-auto border-l border-white/10 glass-panel">
                <SheetHeader className="mb-6 pb-4 border-b border-white/10">
                    <div className="flex justify-between items-center">
                        <SheetTitle className="text-2xl font-bold flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-accent/20 flex items-center justify-center">
                                <DollarSign className="w-5 h-5 text-accent" />
                            </div>
                            <div className="flex flex-col text-left">
                                <span>Pedidos del Cliente</span>
                                <span className="text-sm font-medium text-accent">{customerName}</span>
                            </div>
                        </SheetTitle>
                        {isAdmin && sales.length > 1 && bulkStatus.status === 'idle' && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleBulkDownload}
                                className="h-9 px-3 rounded-xl border-accent/30 text-accent hover:bg-accent/10 font-bold text-xs flex items-center gap-2"
                            >
                                <DownloadCloud className="w-4 h-4" />
                                <span className="hidden sm:inline">ZIP de Facturas</span>
                            </Button>
                        )}
                    </div>

                    {bulkStatus.status !== 'idle' && bulkStatus.status !== 'completed' && (
                        <div className="mt-4 p-3 bg-white/5 rounded-xl border border-white/10 space-y-2">
                            <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                                <span>Procesando ZIP</span>
                                <span>{bulkStatus.progress} / {bulkStatus.total}</span>
                            </div>
                            <Progress value={(bulkStatus.progress / bulkStatus.total) * 100} className="h-1.5 bg-white/10" />
                        </div>
                    )}
                </SheetHeader>

                <div className="space-y-4">
                    {sales.length > 0 && (
                        <Button
                            variant="ghost"
                            className="w-full justify-between h-12 bg-accent/5 hover:bg-accent/10 rounded-2xl border border-accent/10 font-bold text-accent group"
                            onClick={handleViewAllInMain}
                        >
                            <span className="flex items-center gap-2">
                                <TrendingUp className="w-4 h-4" />
                                Ver historial completo en Ventas
                            </span>
                            <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </Button>
                    )}

                    {isLoading ? (
                        <div className="flex justify-center p-8">
                            <Loader2 className="w-8 h-8 animate-spin text-accent" />
                        </div>
                    ) : sales.length === 0 ? (
                        <div className="text-center py-16 px-8 bg-white/5 rounded-[2rem] border border-dashed border-white/10 flex flex-col items-center gap-4">
                            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-2">
                                <Receipt className="w-8 h-8 text-white/20" />
                            </div>
                            <h3 className="text-lg font-bold text-white/80">Sin historial aún</h3>
                            <p className="text-muted-foreground text-sm max-w-[200px] mx-auto font-medium">
                                Este cliente no tiene ventas registradas en el sistema todavía.
                            </p>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => onOpenChange(false)}
                                className="mt-4 rounded-xl border-white/10 hover:bg-white/10"
                            >
                                Regresar
                            </Button>
                        </div>
                    ) : (
                        <>
                            {sales.map((sale) => (
                                <div key={sale.id} className="luxe-card p-4 flex flex-col gap-3 group">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                                                    {sale.ref || sale.id.slice(0, 8)}
                                                </span>
                                                {getStatusBadge(sale.estado)}
                                            </div>
                                            <p className="font-bold text-foreground">
                                                {sale?.modelo ?? '-'}
                                            </p>
                                            <p className="text-xs font-medium text-muted-foreground mt-1">
                                                {formatDate(sale.fecha.toString())}
                                            </p>
                                        </div>

                                        <div className="text-right">
                                            <p className="text-sm font-black text-accent">{formatCOP(sale.total)}</p>
                                            {sale.deuda > 0 && (
                                                <p className="text-xs font-bold text-destructive mt-1">Saldo: {formatCOP(sale.deuda)}</p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="pt-3 mt-1 border-t border-white/5 flex justify-end">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleDownloadInvoice(sale.id)}
                                            disabled={downloadingInvoice === sale.id}
                                            className="h-8 px-3 rounded-lg text-xs font-bold text-muted-foreground hover:text-accent hover:bg-accent/10 transition-colors"
                                        >
                                            {downloadingInvoice === sale.id ? (
                                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            ) : (
                                                <Receipt className="w-4 h-4 mr-2" />
                                            )}
                                            Factura
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </>
                    )}
                </div>
            </SheetContent>
        </Sheet >
    );
}
