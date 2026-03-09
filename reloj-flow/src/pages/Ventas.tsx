import { useState, useEffect, useRef, useCallback } from "react";
import { useVentasStore } from "@/store/useVentasStore";
import { useClientesStore } from "@/store/useClientesStore";
import { useProductosStore } from "@/store/useProductosStore";
import { formatCOP, formatDate } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Pencil, Trash2, X, Filter, DollarSign, Loader2, FileDown, FileSpreadsheet, FileText, LayoutGrid, ChevronRight, Receipt, User, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import VentaDialog from "@/components/VentaDialog";
import PaymentsDialog from "@/components/PaymentsDialog";
import { SaleFilterBar } from "@/components/SaleFilterBar";
import { TableSkeleton } from "@/components/skeletons";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { exportVentasToPDF, exportVentasToExcel } from "@/services/exportService";
import { downloadInvoice, downloadInvoicesZip } from "@/services/salesService";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Venta } from "@/types";

export default function Ventas() {
  const {
    ventas,
    eliminarVenta,
    obtenerVentas,
    cargarMasVentas,
    hasMore,
    isLoading,
    salesFilters,
    setSalesFilters
  } = useVentasStore();

  const { obtenerCliente } = useClientesStore();
  const { categorias } = useProductosStore();
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [searchParams, setSearchParams] = useSearchParams();
  const [ventaDialogOpen, setVentaDialogOpen] = useState(false);
  const [ventaEditando, setVentaEditando] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [ventaAEliminar, setVentaAEliminar] = useState<string | null>(null);
  const [paymentsDialogOpen, setPaymentsDialogOpen] = useState(false);
  const [selectedSale, setSelectedSale] = useState<Venta | null>(null);
  const [downloadingInvoice, setDownloadingInvoice] = useState<string | null>(null);

  // Observer for infinite scroll
  const observer = useRef<IntersectionObserver | null>(null);
  const lastElementRef = useCallback((node: HTMLTableRowElement | null) => {
    if (isLoading) return;
    if (observer.current) observer.current.disconnect();

    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        cargarMasVentas();
      }
    });

    if (node) observer.current.observe(node);
  }, [isLoading, hasMore, cargarMasVentas]);

  useEffect(() => {
    obtenerVentas(true);
  }, [obtenerVentas]);

  useEffect(() => {
    const filtro = searchParams.get('filtro');
    const categoria = searchParams.get('categoria');
    const clienteId = searchParams.get('clienteId');

    if (filtro === 'deuda') {
      setSalesFilters({ estado: 'DEUDA' });
    } else if (filtro === 'mes') {
      const now = new Date();
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
      setSalesFilters({ fechaDesde: firstDay, fechaHasta: lastDay });
    }

    if (categoria && categoria !== 'todas') {
      setSalesFilters({ categoriaId: categoria });
    }

    if (clienteId) {
      setSalesFilters({ clienteId: clienteId });
    }

    if (searchParams.get('action') === 'new') {
      handleNuevaVenta();
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('action');
      setSearchParams(newParams, { replace: true });
    }

    if (filtro || categoria || clienteId) {
      setSearchParams({});
    }
  }, [searchParams, setSearchParams, setSalesFilters]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSalesFilters({ search: e.target.value });
  };

  const handleEditarVenta = (id: string) => {
    setVentaEditando(id);
    setVentaDialogOpen(true);
  };

  const handleNuevaVenta = () => {
    setVentaEditando(null);
    setVentaDialogOpen(true);
  };

  const handleEliminarClick = (id: string) => {
    setVentaAEliminar(id);
    setDeleteDialogOpen(true);
  };

  const handleEliminarConfirm = () => {
    if (ventaAEliminar) {
      eliminarVenta(ventaAEliminar);
      toast.success("Venta eliminada correctamente");
      setVentaAEliminar(null);
      setDeleteDialogOpen(false);
    }
  };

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

  const handleDownloadZip = async () => {
    if (ventas.length === 0) {
      toast.warning("No hay facturas para exportar en la vista actual.");
      return;
    }
    setDownloadingInvoice("zip");
    try {
      const ids = ventas.map(v => v.id);
      const dateName = new Date().toLocaleString('es-CO', { month: 'long', year: 'numeric' });
      await downloadInvoicesZip(ids, dateName);
      toast.success(`Archivo ZIP con ${ventas.length} facturas descargado.`);
    } catch (error) {
      toast.error("Error al comprimir las facturas.");
    } finally {
      setDownloadingInvoice(null);
    }
  };

  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case 'PAGADA':
        return (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20 text-green-500">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-widest">Pagada</span>
          </div>
        );
      case 'PARCIAL':
        return (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/10 border border-accent/20 text-accent">
            <div className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-widest">Parcial</span>
          </div>
        );
      case 'DEUDA':
        return (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-destructive/10 border border-destructive/20 text-destructive">
            <div className="w-1.5 h-1.5 rounded-full bg-destructive animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-widest">Deuda</span>
          </div>
        );
      default:
        return (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-muted/20 border border-muted/30 text-muted-foreground">
            <span className="text-[10px] font-black uppercase tracking-widest">Cancelada</span>
          </div>
        );
    }
  };

  return (
    <div className="space-y-6 pb-20 md:pb-8">
      {/* Header Estilo Luxe - Gestión de Ventas */}
      <div className="luxe-header mb-8">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center backdrop-blur-md border border-white/20">
              <DollarSign className="w-6 h-6 text-accent" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Gestión de Ventas</h1>
              <p className="text-white/70 text-sm flex items-center gap-2 font-medium">
                <LayoutGrid className="w-4 h-4 text-accent" />
                Control de Ingresos y Seguimiento
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            {isAdmin && (
              <Button
                variant="ghost"
                onClick={handleDownloadZip}
                disabled={downloadingInvoice === 'zip'}
                className="h-11 px-4 rounded-xl border border-white/20 bg-accent/20 text-accent hover:bg-accent hover:text-white font-bold backdrop-blur-sm transition-all shadow-lg"
              >
                {downloadingInvoice === 'zip' ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileDown className="w-4 h-4 mr-2" />}
                ZIP
              </Button>
            )}
            <Button
              variant="ghost"
              onClick={() => exportVentasToPDF(ventas, (id) => obtenerCliente(id)?.name || '-')}
              className="h-11 px-4 rounded-xl border border-white/20 bg-white/10 text-white hover:bg-white/20 font-bold backdrop-blur-sm"
            >
              <FileDown className="w-4 h-4 mr-2" />
              PDF
            </Button>
            <Button
              variant="ghost"
              onClick={() => exportVentasToExcel(ventas, (id) => obtenerCliente(id)?.name || '-')}
              className="h-11 px-4 rounded-xl border border-white/20 bg-white/10 text-white hover:bg-white/20 font-bold backdrop-blur-sm"
            >
              <FileSpreadsheet className="w-4 h-4 mr-2" />
              Excel
            </Button>
          </div>
        </div>

        {/* Decoración Luxe */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-accent/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-1/3 w-32 h-32 bg-white/5 rounded-full blur-2xl" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Main Sales Table Area */}
        <div className="lg:col-span-3 space-y-6">
          <Card className="luxe-card border-none bg-white/40 dark:bg-black/20 backdrop-blur-2xl p-6">
            <div className="flex flex-col md:flex-row items-center justify-between mb-8 gap-4">
              <div className="flex items-center gap-3">
                <div className="w-1.5 h-6 bg-accent rounded-full shadow-[0_0_10px_rgba(var(--accent-rgb),0.5)]" />
                <h3 className="text-xl font-black text-foreground">Registro de Movimientos</h3>
              </div>
              <div className="flex items-center gap-3 w-full md:w-auto">
                <div className="relative flex-1 md:w-80 group">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-accent transition-colors" />
                  <Input
                    placeholder="Buscar ventas, modelos o clientes..."
                    value={salesFilters.search || ''}
                    onChange={handleSearchChange}
                    className="pl-12 h-12 bg-black/5 dark:bg-white/5 border-none rounded-2xl focus-visible:ring-accent/20 font-bold transition-all"
                  />
                </div>
              </div>
            </div>

            {isLoading && ventas.length === 0 ? (
              <TableSkeleton rows={8} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-separate border-spacing-y-3">
                  <thead>
                    <tr className="text-muted-foreground">
                      <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-[0.2em] opacity-40 hide-on-mobile">ID / Ref</th>
                      <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-[0.2em] opacity-40">Detalle de Operación</th>
                      <th className="px-6 py-4 text-right text-[10px] font-black uppercase tracking-[0.2em] opacity-40">Monto Total</th>
                      <th className="px-6 py-4 text-center text-[10px] font-black uppercase tracking-[0.2em] opacity-40 hide-on-mobile">Estado</th>
                      <th className="px-6 py-4 text-right text-[10px] font-black uppercase tracking-[0.2em] opacity-40">Gestión</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ventas.map((venta, index) => {
                      const isLastElement = index === ventas.length - 1;
                      return (
                        <tr
                          key={venta.id}
                          ref={isLastElement ? lastElementRef : null}
                          className="group relative transition-all duration-500 hover:translate-x-1"
                        >
                          <td className="px-6 py-5 bg-white/30 dark:bg-white/5 first:rounded-l-[1.5rem] last:rounded-r-[1.5rem] border-y border-l border-white/10 hide-on-mobile">
                            <span className="text-xs font-black text-accent/70 font-mono tracking-tighter">#{venta.id.slice(-6).toUpperCase()}</span>
                          </td>
                          <td className="px-6 py-5 bg-white/30 dark:bg-white/5 border-y border-white/10">
                            <div className="flex flex-col">
                              <span className="text-sm font-black text-foreground group-hover:text-accent transition-colors">
                                {venta.modelo || venta.product?.nombre}
                              </span>
                              <div className="flex items-center gap-2 mt-1">
                                <User className="w-3 h-3 text-muted-foreground/40" />
                                <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">{venta.customer?.name}</span>
                              </div>
                              <div className="show-on-mobile mt-2">
                                {getEstadoBadge(venta.estado)}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-5 bg-white/30 dark:bg-white/5 border-y border-white/10 text-right">
                            <span className="text-base font-black text-foreground">
                              {formatCOP(venta.total)}
                            </span>
                          </td>
                          <td className="px-6 py-5 bg-white/30 dark:bg-white/5 border-y border-white/10 text-center hide-on-mobile">
                            {getEstadoBadge(venta.estado)}
                          </td>
                          <td className="px-6 py-5 bg-white/30 dark:bg-white/5 last:rounded-r-[1.5rem] border-y border-r border-white/10 text-right">
                            <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-all duration-300">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDownloadInvoice(venta.id)}
                                className="h-9 w-9 rounded-xl text-muted-foreground hover:bg-accent/10 hover:text-accent"
                                disabled={downloadingInvoice === venta.id}
                              >
                                {downloadingInvoice === venta.id
                                  ? <Loader2 className="w-4 h-4 animate-spin" />
                                  : <Receipt className="w-4 h-4" />}
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleEditarVenta(venta.id)}
                                className="h-9 w-9 rounded-xl text-muted-foreground hover:bg-black/5 dark:hover:bg-white/10 hover:text-foreground"
                              >
                                <Pencil className="w-4 h-4" />
                              </Button>
                              {isAdmin && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleEliminarClick(venta.id)}
                                  className="h-9 w-9 rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        {/* Sidebar Summary Area */}
        <div className="space-y-6">
          <Card className="luxe-card bg-gradient-to-br from-[#121212] to-[#252525] text-white overflow-hidden relative border-none p-8 flex flex-col justify-between h-64 shadow-2xl">
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-8 opacity-40">
                <TrendingUp className="w-3.5 h-3.5" />
                <span className="text-[10px] font-black uppercase tracking-[0.3em]">Quick Performance</span>
              </div>
              <div className="space-y-6">
                <div>
                  <p className="text-[10px] opacity-40 font-black uppercase tracking-widest mb-2">Ingresos Consolidados</p>
                  <p className="text-3xl font-black tracking-tighter">{formatCOP(ventas.reduce((acc, v) => acc + v.total, 0))}</p>
                </div>
              </div>
            </div>

            <div className="relative z-10 pt-4 border-t border-white/5">
              <p className="text-[9px] opacity-40 font-black uppercase tracking-widest mb-1">Cuentas por Cobrar</p>
              <div className="flex items-center justify-between">
                <span className="text-xl font-black text-accent">{formatCOP(ventas.reduce((acc, v) => acc + v.deuda, 0))}</span>
                <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center">
                  <DollarSign className="w-4 h-4 text-accent" />
                </div>
              </div>
            </div>

            {/* Abstract Design Elements */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-accent/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full blur-2xl" />
          </Card>

          <Card className="luxe-card border-none bg-white/40 dark:bg-black/20 backdrop-blur-2xl p-6">
            <div className="flex items-center gap-3 mb-6">
              <Filter className="w-4 h-4 text-accent" />
              <h3 className="text-sm font-black uppercase tracking-widest text-foreground">Filtros Avanzados</h3>
            </div>
            <div className="space-y-2">
              {categorias.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSalesFilters({ categoriaId: salesFilters.categoriaId === cat.id ? undefined : cat.id })}
                  className={cn(
                    "w-full flex items-center justify-between p-4 rounded-2xl transition-all duration-300 group/cat",
                    salesFilters.categoriaId === cat.id
                      ? "bg-accent shadow-xl shadow-accent/30 text-white"
                      : "bg-black/5 dark:bg-white/5 text-muted-foreground hover:bg-black/10 dark:hover:bg-white/10 hover:translate-x-1"
                  )}
                >
                  <span className="text-[10px] font-black uppercase tracking-widest">{cat.nombre}</span>
                  <div className={cn(
                    "w-6 h-6 rounded-full flex items-center justify-center transition-all",
                    salesFilters.categoriaId === cat.id ? "bg-white/20" : "bg-black/5 dark:bg-white/5 group-hover/cat:bg-accent/20"
                  )}>
                    <ChevronRight className={cn("w-3 h-3 transition-colors", salesFilters.categoriaId === cat.id ? "text-white" : "text-muted-foreground group-hover/cat:text-accent")} />
                  </div>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {ventaDialogOpen && (
        <VentaDialog
          open={ventaDialogOpen}
          onOpenChange={setVentaDialogOpen}
          ventaId={ventaEditando}
        />
      )}

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="rounded-[2rem] border-none p-8">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-bold">¿Confirmar eliminación?</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-500 font-medium pt-2">
              Esta acción no se puede deshacer. La venta será eliminada permanentemente de los registros.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="pt-6">
            <AlertDialogCancel className="rounded-xl border-border h-11 px-6 font-semibold">Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleEliminarConfirm} className="rounded-xl bg-red-600 hover:bg-red-700 h-11 px-6 font-bold shadow-lg shadow-red-100">
              Eliminar Registro
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <PaymentsDialog
        open={paymentsDialogOpen}
        onOpenChange={setPaymentsDialogOpen}
        saleId={selectedSale?.id || ''}
        saleTotal={selectedSale?.total || 0}
        saleDeuda={selectedSale?.deuda || 0}
        onPaymentCreated={() => {
          obtenerVentas(true);
        }}
      />
    </div>
  );
}
