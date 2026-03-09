import { create } from 'zustand';
import { Modelo, Categoria } from '@/types';
import { productsService, ProductFilterParams } from '@/services/productsService';

const categoriasIniciales: Categoria[] = [
    { id: '0001', nombre: 'Relojes', descripcion: 'Relojes de lujo y accesorios', color: 'hsl(var(--primary))' },
    { id: '0002', nombre: 'Joyas', descripcion: 'Anillos, collares, pulseras', color: 'hsl(var(--accent))' },
    { id: '0003', nombre: 'Otros', descripcion: 'Otros productos', color: 'hsl(var(--secondary))' },
];

interface ProductosState {
    modelos: Modelo[];
    categorias: Categoria[];

    // Pagination state
    nextCursor: string | null;
    hasMore: boolean;
    isLoading: boolean;

    // Filters State
    filters: ProductFilterParams;
    setFilters: (filters: Partial<ProductFilterParams>) => void;

    // Actions
    agregarModelo: (modelo: Omit<Modelo, 'id'>) => Promise<void>;
    actualizarModelo: (id: string, modelo: Partial<Modelo>) => Promise<void>;
    eliminarModelo: (id: string) => Promise<void>;
    obtenerModelo: (id: string) => Modelo | undefined;
    obtenerModelos: (reset?: boolean) => Promise<void>;
    cargarMasModelos: () => Promise<void>;
    obtenerCategorias: () => Promise<void>;
}

export const useProductosStore = create<ProductosState>((set, get) => ({
    modelos: [],
    categorias: categoriasIniciales,
    nextCursor: null,
    hasMore: true,
    isLoading: false,
    filters: {},

    setFilters: (newFilters) => {
        set((state) => ({
            filters: { ...state.filters, ...newFilters },
            modelos: [],
            nextCursor: null,
            hasMore: true
        }));
        get().obtenerModelos(true);
    },

    obtenerModelo: (id) => get().modelos.find((m) => m.id === id),

    agregarModelo: async (modelo) => {
        try {
            const nuevoProducto = await productsService.create({
                ref: modelo.ref,
                nombre: modelo.nombre,
                costoBase: modelo.costoBase,
                precioSugerido: modelo.precioSugerido,
                imagen: modelo.imagen,
                categoriaId: modelo.categoriaId,
                stock: modelo.stock,
                stockMinimo: modelo.stockMinimo,
            });
            set((state) => ({
                modelos: [...state.modelos, nuevoProducto as unknown as Modelo],
            }));
        } catch (error) {
            console.error('Error al crear producto:', error);
            throw error;
        }
    },

    actualizarModelo: async (id, modeloActualizado) => {
        try {
            const productoActualizado = await productsService.update(id, {
                ref: modeloActualizado.ref,
                nombre: modeloActualizado.nombre,
                costoBase: modeloActualizado.costoBase,
                precioSugerido: modeloActualizado.precioSugerido,
                imagen: modeloActualizado.imagen,
                categoriaId: modeloActualizado.categoriaId,
                stock: modeloActualizado.stock,
                stockMinimo: modeloActualizado.stockMinimo,
            });
            set((state) => ({
                modelos: state.modelos.map((m) =>
                    m.id === id ? (productoActualizado as unknown as Modelo) : m
                ),
            }));
        } catch (error) {
            console.error('Error al actualizar producto:', error);
            throw error;
        }
    },

    eliminarModelo: async (id) => {
        try {
            await productsService.delete(id);
            set((state) => ({
                modelos: state.modelos.filter((m) => m.id !== id),
            }));
        } catch (error) {
            console.error('Error al eliminar producto:', error);
            throw error;
        }
    },

    obtenerModelos: async (reset = false) => {
        try {
            const { filters } = get();
            set({ isLoading: true });
            if (reset) {
                set({ modelos: [], nextCursor: null, hasMore: true });
            }

            const response = await productsService.getAll({
                limit: 20,
                ...filters
            });

            if ('pagination' in response) {
                set({
                    modelos: response.data as unknown as Modelo[],
                    nextCursor: response.pagination.nextCursor,
                    hasMore: response.pagination.hasMore,
                    isLoading: false
                });
            } else {
                set({ modelos: response as unknown as Modelo[], isLoading: false, hasMore: false });
            }
        } catch (error) {
            console.error('Error al obtener productos:', error);
            set({ isLoading: false });
        }
    },

    cargarMasModelos: async () => {
        const { nextCursor, hasMore, isLoading, filters } = get();
        if (!hasMore || isLoading || !nextCursor) return;

        try {
            set({ isLoading: true });
            const response = await productsService.getAll({
                cursor: nextCursor,
                limit: 20,
                ...filters
            });

            if ('pagination' in response) {
                set((state) => ({
                    modelos: [...state.modelos, ...(response.data as unknown as Modelo[])],
                    nextCursor: response.pagination.nextCursor,
                    hasMore: response.pagination.hasMore,
                    isLoading: false
                }));
            } else {
                set({ isLoading: false, hasMore: false });
            }
        } catch (error) {
            console.error('Error al cargar más productos:', error);
            set({ isLoading: false });
        }
    },

    obtenerCategorias: async () => {
        try {
            const { data } = await import('@/lib/api').then(m => m.default.get('/categories'));
            set({ categorias: data });
        } catch (error) {
            console.error('Error al obtener categorías:', error);
        }
    },
}));
