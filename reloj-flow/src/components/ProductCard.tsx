import { Modelo } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
    MoreVertical,
    Pencil,
    Trash2,
    Package,
    TrendingUp,
    Watch
} from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getImageUrl, cn } from "@/lib/utils";
import { formatCOP } from "@/lib/formatters";

interface ProductCardProps {
    modelo: Modelo;
    categoriaNombre: string;
    onEdit: (modelo: Modelo) => void;
    onDelete: (id: string) => void;
    isAdmin: boolean;
}

export function ProductCard({ modelo, categoriaNombre, onEdit, onDelete, isAdmin }: ProductCardProps) {
    const isLowStock = (modelo.stock || 0) <= (modelo.stockMinimo || 5);
    const noStock = (modelo.stock || 0) === 0;

    return (
        <Card className="luxe-card border-none group overflow-hidden hover:translate-y-[-4px] transition-all duration-500 bg-white/10 dark:bg-black/80 backdrop-blur-xl border border-white/10 dark:border-white/5 flex flex-col h-[480px]">
            <CardContent className="p-4 flex flex-col h-full bg-white/20 dark:bg-black/60">
                {/* Header: Status and Menu */}
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                        <div className={cn(
                            "w-2 h-2 rounded-full",
                            noStock ? "bg-destructive shadow-[0_0_8px_rgba(239,68,68,0.4)]" :
                                (isLowStock ? "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.4)]" : "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]")
                        )} />
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground">
                            {noStock ? 'Agotado' : (isLowStock ? 'Bajo Stock' : 'Disponible')}
                        </span>
                    </div>

                    <DropdownMenu modal={false}>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors">
                                <MoreVertical className="w-4 h-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="luxe-dropdown min-w-[120px]">
                            <DropdownMenuItem onClick={() => onEdit(modelo)} className="gap-2 focus:bg-accent/10 focus:text-accent cursor-pointer">
                                <Pencil className="w-4 h-4" /> Editar
                            </DropdownMenuItem>
                            {isAdmin && (
                                <DropdownMenuItem onClick={() => onDelete(modelo.id)} className="gap-2 text-destructive focus:text-destructive focus:bg-destructive/10 cursor-pointer">
                                    <Trash2 className="w-4 h-4" /> Eliminar
                                </DropdownMenuItem>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                {/* Product Image - Seamless Luxe Presentation */}
                <div className="relative h-52 mb-5 group-hover:scale-[1.05] transition-transform duration-700 ease-out flex-shrink-0">
                    {/* Background matching typical product photography (Pure White) */}
                    <div className="absolute inset-0 bg-white dark:bg-gray-900 rounded-[1.8rem] shadow-sm overflow-hidden" />

                    {modelo.imagen ? (
                        <img
                            src={getImageUrl(modelo.imagen)}
                            alt={modelo.nombre}
                            className="w-full h-full object-contain z-10 relative transition-all duration-700"
                            style={{
                                filter: 'contrast(1.02) brightness(1.3)'
                            }}
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center rounded-[1.8rem] z-10 relative opacity-20">
                            <Watch className="w-12 h-12 text-accent" />
                        </div>
                    )}

                    {/* Subtle Gradient Overlay only on Hover for more depth */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none rounded-[1.8rem]" />
                </div>

                {/* Product Name & Brand */}
                <div className="mb-4 flex-shrink-0">
                    <h3 className="font-bold text-base leading-tight truncate group-hover:text-accent transition-colors">
                        {modelo.nombre}
                    </h3>
                    <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest opacity-70">REF: {modelo.ref}</p>
                </div>

                {/* Info Grid (Better visibility) */}
                <div className="space-y-3 mt-1">
                    <div className="grid grid-cols-2 gap-2">
                        <div className="flex flex-col items-center justify-center text-center py-1">
                            <span className="text-xs font-black text-foreground mb-0.5 truncate w-full">{modelo.ref}</span>
                            <span className="text-[8px] font-bold uppercase tracking-widest text-muted-foreground/80">Referencia</span>
                        </div>
                        <div className="flex flex-col items-center justify-center text-center py-1">
                            <span className="text-sm font-black text-foreground mb-0.5 truncate w-full">{formatCOP(modelo.precioSugerido)}</span>
                            <span className="text-[8px] font-bold uppercase tracking-widest text-muted-foreground/80">Precio</span>
                        </div>
                    </div>

                    <div className="flex flex-col items-center justify-center text-center pt-2 border-t border-black/[0.03] dark:border-white/[0.03]">
                        <span className="text-[10px] font-black text-foreground uppercase mb-0.5 truncate w-full tracking-[0.1em]">{categoriaNombre}</span>
                        <span className="text-[8px] font-bold uppercase tracking-widest text-muted-foreground/80">Categoría</span>
                    </div>
                </div>

                {/* Stock status footer */}
                <div className="mt-auto flex items-center justify-between px-1 pt-6 border-t border-white/5">
                    <div className="flex items-center gap-1.5 grayscale opacity-60 group-hover:grayscale-0 group-hover:opacity-100 transition-all">
                        <Package className={cn("w-3.5 h-3.5", noStock ? "text-destructive" : "text-foreground")} />
                        <span className={cn("text-[10px] font-black", noStock ? "text-destructive" : "text-foreground")}>
                            {modelo.stock || 0} UNI
                        </span>
                    </div>
                    {isAdmin && (
                        <div className="flex items-center gap-1 text-green-500 opacity-60 group-hover:opacity-100 transition-all">
                            <TrendingUp className="w-3.5 h-3.5" />
                            <span className="text-[10px] font-black">
                                +{Math.round(((modelo.precioSugerido - (modelo.costoBase || 0)) / (modelo.costoBase || 1)) * 100)}%
                            </span>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
