import { create } from 'zustand';
import { Cliente } from '@/types';
import { clientesService, CustomerFilterParams } from '@/services/clientesService';

interface ClientesState {
    clientes: Cliente[];

    // Pagination state
    nextCursor: string | null;
    hasMore: boolean;
    isLoading: boolean;

    // Filters State
    filters: CustomerFilterParams;
    setFilters: (filters: Partial<CustomerFilterParams>) => void;

    // Actions
    agregarCliente: (cliente: Omit<Cliente, 'id'>) => Promise<void>;
    actualizarCliente: (id: string, cliente: Partial<Cliente>) => Promise<void>;
    eliminarCliente: (id: string) => Promise<void>;
    obtenerCliente: (id: string) => Cliente | undefined;
    obtenerClientes: (reset?: boolean) => Promise<void>;
    cargarMasClientes: () => Promise<void>;
}

export const useClientesStore = create<ClientesState>((set, get) => ({
    clientes: [],
    nextCursor: null,
    hasMore: true,
    isLoading: false,
    filters: {},

    setFilters: (newFilters) => {
        set((state) => ({
            filters: { ...state.filters, ...newFilters },
            clientes: [],
            nextCursor: null,
            hasMore: true
        }));
        get().obtenerClientes(true);
    },

    obtenerCliente: (id) => get().clientes.find((c) => c.customer_id === id),

    agregarCliente: async (cliente) => {
        try {
            const nuevoCliente = await clientesService.crearCliente(cliente);
            set((state) => ({
                clientes: [...state.clientes, nuevoCliente],
            }));
        } catch (error) {
            console.error('Error al crear cliente:', error);
            throw error;
        }
    },

    actualizarCliente: async (id, clienteActualizado) => {
        try {
            const resp = await clientesService.actualizarCliente(id, clienteActualizado);
            set((state) => ({
                clientes: state.clientes.map((c) => c.customer_id === id ? resp : c),
            }));
        } catch (error) {
            console.error('Error al actualizar cliente:', error);
            throw error;
        }
    },

    eliminarCliente: async (id) => {
        try {
            await clientesService.eliminarCliente(id);
            set((state) => ({
                clientes: state.clientes.filter((c) => c.customer_id !== id),
            }));
        } catch (error) {
            console.error('Error al eliminar cliente:', error);
            throw error;
        }
    },

    obtenerClientes: async (reset = false) => {
        try {
            const { filters } = get();
            set({ isLoading: true });
            if (reset) {
                set({ clientes: [], nextCursor: null, hasMore: true });
            }

            const resp = await clientesService.obtenerClientes({
                limit: 20,
                ...filters
            });

            if (resp && typeof resp === 'object' && 'data' in resp && 'pagination' in resp) {
                set({
                    clientes: resp.data,
                    nextCursor: resp.pagination.nextCursor,
                    hasMore: resp.pagination.hasMore,
                    isLoading: false
                });
            } else if (resp && typeof resp === 'object' && 'data' in resp && Array.isArray(resp.data)) {
                set({ clientes: resp.data, isLoading: false, hasMore: false });
            } else if (Array.isArray(resp)) {
                set({ clientes: resp, isLoading: false, hasMore: false });
            } else {
                set({ clientes: [], isLoading: false, hasMore: false });
            }
        } catch (error) {
            console.error('Error al obtener clientes:', error);
            set({ isLoading: false });
        }
    },

    cargarMasClientes: async () => {
        const { nextCursor, hasMore, isLoading, filters } = get();
        if (!hasMore || isLoading || !nextCursor) return;

        try {
            set({ isLoading: true });
            const response = await clientesService.obtenerClientes({
                cursor: nextCursor,
                limit: 20,
                ...filters
            });

            if (response && typeof response === 'object' && 'data' in response && 'pagination' in response) {
                set((state) => ({
                    clientes: [...state.clientes, ...response.data],
                    nextCursor: response.pagination.nextCursor,
                    hasMore: response.pagination.hasMore,
                    isLoading: false
                }));
            } else {
                set({ isLoading: false, hasMore: false });
            }
        } catch (error) {
            console.error('Error al cargar más clientes:', error);
            set({ isLoading: false });
        }
    },
}));
