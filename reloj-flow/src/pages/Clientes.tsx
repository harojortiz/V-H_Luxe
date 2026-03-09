import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { useVentasStore } from "@/store/useVentasStore";
import { useClientesStore } from "@/store/useClientesStore";
import { formatCOP, formatDate } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { Search, Pencil, Trash2, Phone, Mail, Loader2, ChevronRight, User, Users, ShoppingBag, Receipt, X, DollarSign, TrendingUp } from "lucide-react";
import ClienteDialog from "@/components/ClienteDialog";
import { CustomerFilterBar } from "@/components/CustomerFilterBar";
import { CustomerSalesSheet } from "@/components/CustomerSalesSheet";
import { CustomerCardSkeleton } from "@/components/skeletons";
import { BulkImportDialog } from "@/components/BulkImportDialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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
import { downloadInvoice } from "@/services/salesService";

export default function Clientes() {
  const { ventas } = useVentasStore();
  const {
    eliminarCliente,
    clientes,
    obtenerClientes,
    cargarMasClientes,
    hasMore: customersHasMore,
    isLoading: customersIsLoading,
    filters: customerFilters,
    setFilters: setCustomerFilters
  } = useClientesStore();

  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [clienteDialogOpen, setClienteDialogOpen] = useState(false);
  const [clienteEditando, setClienteEditando] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [clienteAEliminar, setClienteAEliminar] = useState<string | null>(null);
  const [ventasSheetOpen, setVentasSheetOpen] = useState(false);
  const [clienteSeleccionado, setClienteSeleccionado] = useState<{ id: string; name: string } | null>(null);
  const [downloadingInvoice, setDownloadingInvoice] = useState<string | null>(null);
  const [importDialogOpen, setImportDialogOpen] = useState(false);

  // Observer for infinite scroll
  const observer = useRef<IntersectionObserver | null>(null);
  const lastElementRef = useCallback((node: HTMLDivElement | null) => {
    if (customersIsLoading) return;
    if (observer.current) observer.current.disconnect();

    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && customersHasMore) {
        cargarMasClientes();
      }
    });

    if (node) observer.current.observe(node);
  }, [customersIsLoading, customersHasMore, cargarMasClientes]);

  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    obtenerClientes(true);

    // Abrir diálogo de nuevo cliente si viene por parámetro
    if (searchParams.get('action') === 'new') {
      handleNuevoCliente();
      // Limpiar el parámetro para evitar que se abra de nuevo al recargar
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('action');
      setSearchParams(newParams, { replace: true });
    }
  }, [searchParams, obtenerClientes, setSearchParams]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCustomerFilters({ search: e.target.value });
  };

  const getClienteStats = (clienteId: string) => {
    const ventasCliente = ventas.filter((v) => v.clienteId === clienteId);
    const totalCompras = ventasCliente.reduce((sum, v) => sum + v.total, 0); // Usar total en lugar de venta
    const deudaTotal = ventasCliente.reduce((sum, v) => sum + v.deuda, 0);
    return {
      compras: ventasCliente.length,
      totalCompras,
      deudaTotal,
    };
  };

  const handleEditarCliente = (id: string) => {
    setClienteEditando(id);
    setClienteDialogOpen(true);
  };

  const handleNuevoCliente = () => {
    setClienteEditando(null);
    setClienteDialogOpen(true);
  };

  const handleEliminarClick = (id: string) => {
    const ventasCliente = ventas.filter((v) => v.clienteId === id);
    if (ventasCliente.length > 0) {
      toast.error("No se puede eliminar un cliente con ventas asociadas");
      return;
    }
    setClienteAEliminar(id);
    setDeleteDialogOpen(true);
  };

  const handleEliminarConfirm = () => {
    if (clienteAEliminar) {
      eliminarCliente(clienteAEliminar);
      toast.success("Cliente eliminado correctamente");
      setClienteAEliminar(null);
      setDeleteDialogOpen(false);
    }
  };

  const handleVerVentasCliente = (clienteId: string, clienteName: string) => {
    setClienteSeleccionado({ id: clienteId, name: clienteName });
    setVentasSheetOpen(true);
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

  const handleImportarClientes = async (data: Record<string, string | number | null | undefined>[]) => {
    let successCount = 0;
    let errorCount = 0;

    for (const item of data) {
      if (!item['Nombre']) continue; // Evitar vacíos 
      try {
        await useClientesStore.getState().agregarCliente({
          name: item['Nombre'] ? String(item['Nombre']) : '',
          email: item['Email'] ? String(item['Email']) : null,
          phone: item['Teléfono'] ? String(item['Teléfono']) : null,
          direccion: item['Dirección'] ? String(item['Dirección']) : null,
          documento: item['Documento'] ? String(item['Documento']) : null
        });
        successCount++;
      } catch (error) {
        console.error("Error importando cliente:", item, error);
        errorCount++;
      }
    }

    if (errorCount > 0) {
      toast.warning(`Se cargaron ${successCount} clientes. ${errorCount} fallaron.`);
    } else {
      toast.success(`Importación finalizada. ${successCount} clientes añadidos al CRM.`);
    }

    // Recargar
    obtenerClientes(true);
  };

  return (
    <div className="space-y-6 pb-20 md:pb-8">
      {/* Header Estilo Luxe - Clientes */}
      <div className="luxe-header">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center backdrop-blur-md border border-white/20">
              <Users className="w-6 h-6 text-accent" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Directorio de Clientes</h1>
              <p className="text-white/70 text-sm flex items-center gap-2 font-medium">
                <User className="w-4 h-4 text-accent" />
                Gestión y Seguimiento de Cartera
              </p>
            </div>
          </div>
          {isAdmin && (
            <div className="flex gap-3">
              <Button
                variant="ghost"
                onClick={() => setImportDialogOpen(true)}
                className="h-11 px-4 rounded-xl border border-white/20 bg-white/10 text-white hover:bg-white/20 font-bold backdrop-blur-sm"
              >
                <Users className="w-4 h-4 mr-2" />
                Importar
              </Button>
            </div>
          )}
        </div>

        {/* Decoración Luxe */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-accent/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-1/4 w-32 h-32 bg-white/5 rounded-full blur-2xl" />
      </div>

      <Card className="luxe-card border-none p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nombre, teléfono, documento o correo..."
              value={customerFilters.search || ''}
              onChange={handleSearchChange}
              className="pl-11 h-12 bg-muted/50 border-none rounded-xl focus-visible:ring-accent/20 font-medium"
            />
          </div>
          <CustomerFilterBar />
        </div>
      </Card>

      {customersIsLoading && clientes.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {Array.from({ length: 6 }).map((_, i) => (
            <CustomerCardSkeleton key={i} />
          ))}
        </div>
      ) : clientes.length === 0 ? (
        <Card className="luxe-card border-none p-12 text-center text-muted-foreground font-medium bg-muted/30">
          No se encontraron clientes que coincidan con la búsqueda
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {clientes.map((cliente, index) => {
            if (!cliente) return null;
            const stats = getClienteStats(cliente?.customer_id);
            const isLastElement = index === clientes.length - 1;

            return (
              <Card
                key={cliente?.customer_id || index}
                className="luxe-card border-none group overflow-hidden hover:translate-y-[-4px] transition-all duration-500 bg-white/40 dark:bg-black/20 backdrop-blur-2xl flex flex-col h-[340px]"
                ref={isLastElement ? lastElementRef : null}
              >
                <div className="p-6 flex flex-col h-full">
                  {/* Header: Avatar & Actions */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-accent/20 to-accent/5 flex items-center justify-center text-accent border border-accent/10 shadow-inner group-hover:scale-110 transition-transform duration-500">
                        <User className="w-7 h-7" />
                      </div>
                      <div className="overflow-hidden">
                        <h3 className="text-xl font-black text-foreground leading-tight truncate group-hover:text-accent transition-colors">
                          {cliente?.name}
                        </h3>
                        {cliente?.documento && (
                          <p className="text-[10px] text-muted-foreground font-black uppercase tracking-[0.2em] mt-1.5 opacity-60">
                            DOC: {cliente?.documento}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all duration-300">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEditarCliente(cliente?.customer_id)}
                        className="h-8 w-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10"
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      {isAdmin && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEliminarClick(cliente?.customer_id)}
                          className="h-8 w-8 rounded-full hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Contact Info */}
                  <div className="space-y-2.5 mb-6 flex-grow">
                    {cliente?.phone && (
                      <div className="flex items-center gap-3 text-xs font-bold text-muted-foreground/80 hover:text-foreground transition-colors group/item">
                        <Phone className="w-3.5 h-3.5 text-accent/60 group-hover/item:text-accent transition-colors" />
                        {cliente?.phone}
                      </div>
                    )}
                    {cliente?.email && (
                      <div className="flex items-center gap-3 text-xs font-bold text-muted-foreground/80 hover:text-foreground transition-colors group/item">
                        <Mail className="w-3.5 h-3.5 text-accent/60 group-hover/item:text-accent transition-colors" />
                        <span className="truncate">{cliente?.email}</span>
                      </div>
                    )}
                  </div>

                  {/* Statistics Grid */}
                  <div className="grid grid-cols-2 gap-4 py-4 border-t border-black/5 dark:border-white/5">
                    <button
                      onClick={() => handleVerVentasCliente(cliente.customer_id!, cliente.name)}
                      className="flex flex-col items-start gap-1 group/stat hover:translate-x-1 transition-transform"
                    >
                      <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/40">Compras</span>
                      <div className="flex items-center gap-1.5 font-black text-sm">
                        <ShoppingBag className="w-4 h-4 text-accent" />
                        {stats.compras} Vtas
                        <ChevronRight className="w-3 h-3 text-accent opacity-0 group-hover/stat:opacity-100 transition-all -translate-x-2 group-hover/stat:translate-x-0" />
                      </div>
                    </button>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/40">Inversión Total</span>
                      <span className="font-black text-sm text-foreground">
                        {formatCOP(stats.totalCompras)}
                      </span>
                    </div>
                  </div>

                  {/* Debt Indicator - Elegant floating style */}
                  {stats.deudaTotal > 0 && (
                    <div className="mt-2 p-3 rounded-2xl bg-destructive/10 border border-destructive/10 flex justify-between items-center text-destructive animate-pulse-subtle">
                      <div className="flex flex-col">
                        <span className="text-[8px] font-black uppercase tracking-widest opacity-70">Saldo Pendiente</span>
                        <span className="text-sm font-black">{formatCOP(stats.deudaTotal)}</span>
                      </div>
                      <div className="w-8 h-8 rounded-full bg-destructive/20 flex items-center justify-center">
                        <DollarSign className="w-4 h-4" />
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {customersIsLoading && (
        <div className="flex justify-center p-8">
          <Loader2 className="w-8 h-8 animate-spin text-slate-200" />
        </div>
      )}

      <ClienteDialog
        open={clienteDialogOpen}
        onOpenChange={setClienteDialogOpen}
        clienteId={clienteEditando}
      />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="rounded-[2rem] border-none p-8">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-bold">¿Eliminar Cliente?</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-500 font-medium pt-2">
              Se eliminará el perfil permanentemente. Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="pt-6">
            <AlertDialogCancel className="rounded-xl border-border h-11 px-6 font-semibold">Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleEliminarConfirm} className="rounded-xl bg-red-600 hover:bg-red-700 h-11 px-6 font-bold shadow-lg shadow-red-100">
              Eliminar Perfil
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <BulkImportDialog
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        entityName="Clientes"
        description="Agrega nuevos prospectos a tu CRM de Luxe con un archivo Excel."
        expectedColumns={['Nombre', 'Documento', 'Teléfono', 'Email', 'Dirección', 'Notas']}
        templateFileName="plantilla_clientes"
        onImport={handleImportarClientes}
      />

      {clienteSeleccionado && (
        <CustomerSalesSheet
          open={ventasSheetOpen}
          onOpenChange={setVentasSheetOpen}
          customerId={clienteSeleccionado.id}
          customerName={clienteSeleccionado.name}
        />
      )}
    </div>
  );
}
