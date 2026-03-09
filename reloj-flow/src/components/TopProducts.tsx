import { TrendingUp, Package } from 'lucide-react';

interface TopProduct {
    id: string;
    name: string;
    price: number;
    category?: { name: string };
    totalSold: number;
    revenue: number;
}

interface TopProductsProps {
    products: TopProduct[];
}

export function TopProducts({ products }: TopProductsProps) {
    return (
        <div className="luxe-card border-none overflow-hidden h-full">
            <div className="flex items-center justify-between mb-8 border-b border-white/10 bg-white/5 dark:bg-black/20 p-6 -mt-6 -mx-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                        <TrendingUp className="w-5 h-5 text-accent" />
                    </div>
                    <h3 className="text-lg font-bold">
                        Productos Más Vendidos
                    </h3>
                </div>
            </div>

            {products.length > 0 ? (
                <div className="space-y-4">
                    {products.map((product, index) => (
                        <div
                            key={`${product.id}-${index}`}
                            className="flex items-center justify-between group p-3 rounded-2xl hover:bg-white/10 dark:hover:bg-white/5 transition-all duration-300"
                        >
                            <div className="flex items-center gap-4">
                                <div className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black transition-all ${index === 0 ? 'bg-accent text-white shadow-lg shadow-accent/20' : 'bg-white/10 dark:bg-black/40 text-muted-foreground'}`}>
                                    {index + 1}
                                </div>

                                <div className="flex-shrink-0">
                                    <Package className="w-8 h-8 text-accent/30 group-hover:text-accent transition-colors" />
                                </div>

                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-bold truncate group-hover:text-accent transition-colors">
                                        {product.name}
                                    </p>
                                    <p className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground/60 mt-1">
                                        {product.category?.name || 'Sin categoría'}
                                    </p>
                                </div>
                            </div>

                            <div className="text-right">
                                <p className="text-sm font-black text-accent bg-accent/5 px-4 py-2 rounded-xl border border-accent/10 whitespace-nowrap group-hover:bg-accent group-hover:text-white transition-all duration-300">
                                    ${(product.revenue || 0).toLocaleString('es-CO')}
                                </p>
                                <p className="text-[10px] text-muted-foreground/60 font-medium tracking-[0.1em] mt-2 uppercase text-right">
                                    {product.totalSold} vendidos
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
                    <Package className="w-12 h-12 mb-2 opacity-20" />
                    <p className="font-medium text-sm">No hay datos de productos vendidos</p>
                </div>
            )}
        </div>
    );
}
