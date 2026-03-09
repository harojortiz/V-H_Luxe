import { create } from 'zustand';
import { Venta } from '@/types';
import { crearSale, actualizarSale, eliminarSale, obtenerSales, SaleFilterParams } from '@/services/salesService';

interface VentasState {
  ventas: Venta[];

  // Sales Pagination state
  nextCursor: string | null;
  hasMore: boolean;
  isLoading: boolean;

  agregarVenta: (venta: Omit<Venta, 'id'>) => Promise<void>;
  actualizarVenta: (id: string, venta: Partial<Venta>) => Promise<void>;
  eliminarVenta: (id: string) => Promise<void>;
  obtenerVentas: (reset?: boolean) => Promise<void>;
  cargarMasVentas: () => Promise<void>;

  // Filters State (Sales)
  salesFilters: SaleFilterParams;
  setSalesFilters: (filters: Partial<SaleFilterParams>) => void;
}

export const useVentasStore = create<VentasState>((set, get) => ({
  ventas: [],
  salesFilters: {},

  nextCursor: null,
  hasMore: true,
  isLoading: false,

  agregarVenta: async (venta) => {
    try {
      const nuevaVenta = await crearSale({
        modeloId: venta.modeloId,
        ref: venta.ref || undefined,
        modelo: venta.modelo || undefined,
        neto: venta.neto,
        iva19: venta.iva19,
        total: venta.total,
        cuota1: venta.cuota1,
        cuota2: venta.cuota2,
        deuda: venta.deuda,
        venta: venta.venta,
        ganancias: venta.ganancias,
        clienteId: venta.clienteId,
        fecha: new Date(venta.fecha),
        estado: venta.estado,
        notas: venta.notas || undefined,
        costoBase: venta.costoBase || undefined,
        categoriaId: venta.categoriaId,
      });
      console.log('Venta creada:', nuevaVenta);
      set((state) => ({
        ventas: [nuevaVenta, ...state.ventas],
      }));
    } catch (error) {
      console.error('Error al crear venta:', error);
      throw error;
    }
  },

  actualizarVenta: async (id, ventaActualizada) => {
    try {
      const dataToUpdate = {
        ...ventaActualizada,
        fecha: ventaActualizada.fecha ? new Date(ventaActualizada.fecha) : undefined
      };

      const ventaActualizadaResponse = await actualizarSale(id, dataToUpdate as Parameters<typeof actualizarSale>[1]);
      set((state) => ({
        ventas: state.ventas.map((v) => v.id === id ? ventaActualizadaResponse : v),
      }));
    } catch (error) {
      console.error('Error al actualizar venta:', error);
      throw error;
    }
  },

  eliminarVenta: async (id) => {
    try {
      await eliminarSale(id);
      set((state) => ({
        ventas: state.ventas.filter((v) => v.id !== id),
      }));
    } catch (error) {
      console.error('Error al eliminar venta:', error);
      throw error;
    }
  },

  setSalesFilters: (filters) => {
    set((state) => ({
      salesFilters: { ...state.salesFilters, ...filters },
      ventas: [],
      nextCursor: null,
      hasMore: true
    }));
    get().obtenerVentas(true);
  },

  obtenerVentas: async (reset = false) => {
    try {
      const { salesFilters } = get();
      set({ isLoading: true });
      if (reset) {
        set({ ventas: [], nextCursor: null, hasMore: true });
      }

      const response = await obtenerSales({ limit: 20, ...salesFilters });

      if ('pagination' in response) {
        set({
          ventas: response.data,
          nextCursor: response.pagination.nextCursor,
          hasMore: response.pagination.hasMore,
          isLoading: false
        });
      } else {
        set({ ventas: response, isLoading: false, hasMore: false });
      }
    } catch (error) {
      console.error('Error al obtener ventas:', error);
      set({ isLoading: false });
    }
  },

  cargarMasVentas: async () => {
    const { nextCursor, hasMore, isLoading, salesFilters } = get();
    if (!hasMore || isLoading || !nextCursor) return;

    try {
      set({ isLoading: true });
      const response = await obtenerSales({ cursor: nextCursor, limit: 20, ...salesFilters });

      if ('pagination' in response) {
        set((state) => ({
          ventas: [...state.ventas, ...response.data],
          nextCursor: response.pagination.nextCursor,
          hasMore: response.pagination.hasMore,
          isLoading: false
        }));
      } else {
        set({ isLoading: false, hasMore: false });
      }
    } catch (error) {
      console.error('Error al cargar más ventas:', error);
      set({ isLoading: false });
    }
  },
}));