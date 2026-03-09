import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
    ClipboardList,
    Search,
    Filter,
    User,
    Activity,
    Calendar,
    ChevronLeft,
    ChevronRight,
    Database
} from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { auditService, AuditLog } from '@/services/auditService';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

const AuditLogs: React.FC = () => {
    const [logs, setLogs] = useState<AuditLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [total, setTotal] = useState(0);
    const [offset, setOffset] = useState(0);
    const limit = 15;

    const [filters, setFilters] = useState({
        action: '',
        entity: ''
    });

    const fetchLogs = async () => {
        try {
            setLoading(true);
            const data = await auditService.getAll({
                ...filters,
                limit,
                offset
            });
            setLogs(data.data);
            setTotal(data.pagination.total);
        } catch (error) {
            console.error('Error fetching audit logs:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLogs();
    }, [offset, filters]);

    const getActionBadge = (action: string) => {
        if (action.includes('CREATE')) return <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">Crear</Badge>;
        if (action.includes('UPDATE')) return <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/20">Editar</Badge>;
        if (action.includes('DELETE')) return <Badge className="bg-rose-500/10 text-rose-500 border-rose-500/20">Eliminar</Badge>;
        if (action.includes('LOGIN')) return <Badge className="bg-blue-500/10 text-blue-500 border-blue-500/20">Acceso</Badge>;
        return <Badge variant="outline">{action}</Badge>;
    };

    const getEntityIcon = (entity: string) => {
        switch (entity) {
            case 'Sale': return <ClipboardList className="w-4 h-4 text-accent" />;
            case 'Product': return <Database className="w-4 h-4 text-accent" />;
            case 'Customer': return <User className="w-4 h-4 text-accent" />;
            case 'User': return <Activity className="w-4 h-4 text-accent" />;
            default: return <Database className="w-4 h-4 text-accent" />;
        }
    };

    return (
        <div className="container mx-auto p-4 lg:p-8 max-w-7xl animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-black text-primary dark:text-white tracking-tight flex items-center gap-3">
                        <ClipboardList className="w-8 h-8 text-accent" />
                        HISTORIAL DE ACTIVIDAD
                    </h1>
                    <p className="text-muted-foreground mt-1">Monitoreo de auditoría y acciones del sistema</p>
                </div>
            </div>

            <Card className="bg-card/30 backdrop-blur-sm border-border/40 shadow-xl overflow-hidden mb-6">
                <CardContent className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                        <div className="space-y-2">
                            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Entidad</label>
                            <Select
                                onValueChange={(v) => setFilters(f => ({ ...f, entity: v === 'all' ? '' : v }))}
                                defaultValue="all"
                            >
                                <SelectTrigger className="bg-background/50">
                                    <SelectValue placeholder="Todas las entidades" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todas</SelectItem>
                                    <SelectItem value="Sale">Ventas</SelectItem>
                                    <SelectItem value="Product">Productos</SelectItem>
                                    <SelectItem value="Customer">Clientes</SelectItem>
                                    <SelectItem value="User">Usuarios</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2 md:col-span-2">
                            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Acción</label>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                <Input
                                    placeholder="Filtrar por acción (ej: CREATE_SALE)..."
                                    className="pl-10 bg-background/50"
                                    onChange={(e) => setFilters(f => ({ ...f, action: e.target.value.toUpperCase() }))}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-border/40 overflow-hidden">
                        <Table>
                            <TableHeader className="bg-muted/50">
                                <TableRow>
                                    <TableHead className="w-[180px] font-bold text-xs uppercase">Fecha</TableHead>
                                    <TableHead className="w-[150px] font-bold text-xs uppercase">Usuario</TableHead>
                                    <TableHead className="w-[120px] font-bold text-xs uppercase text-center">Acción</TableHead>
                                    <TableHead className="w-[120px] font-bold text-xs uppercase">Entidad</TableHead>
                                    <TableHead className="w-[100px] font-bold text-xs uppercase">ID Ref</TableHead>
                                    <TableHead className="font-bold text-xs uppercase">Detalles</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    Array.from({ length: 5 }).map((_, i) => (
                                        <TableRow key={i}>
                                            <TableCell colSpan={6} className="h-12 animate-pulse bg-muted/20"></TableCell>
                                        </TableRow>
                                    ))
                                ) : logs.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-32 text-center text-muted-foreground italic">
                                            No se encontraron registros de actividad
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    logs.map((log) => (
                                        <motion.tr
                                            key={log.id}
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            className="hover:bg-muted/30 transition-colors"
                                        >
                                            <TableCell className="text-xs text-muted-foreground font-medium">
                                                <div className="flex items-center gap-2">
                                                    <Calendar className="w-3 h-3 text-accent/60" />
                                                    {format(new Date(log.createdAt), 'dd MMM, HH:mm:ss', { locale: es })}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <div className="w-6 h-6 rounded-full bg-accent/20 flex items-center justify-center text-[10px] font-bold text-accent">
                                                        {log.userName.charAt(0)}
                                                    </div>
                                                    <span className="text-sm font-semibold truncate max-w-[120px]">{log.userName}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center">
                                                {getActionBadge(log.action)}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    {getEntityIcon(log.entity)}
                                                    <span className="text-xs font-medium uppercase tracking-tighter">{log.entity}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <code className="text-[10px] bg-muted px-1.5 py-0.5 rounded font-mono text-accent font-bold">
                                                    {log.entityId || 'N/A'}
                                                </code>
                                            </TableCell>
                                            <TableCell className="max-w-xs">
                                                <p className="text-xs text-muted-foreground truncate italic">
                                                    {log.details ? JSON.stringify(log.details) : 'Sin detalles adicionales'}
                                                </p>
                                            </TableCell>
                                        </motion.tr>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>

                    <div className="flex items-center justify-between mt-6">
                        <p className="text-sm text-muted-foreground font-medium">
                            Mostrando <span className="text-primary font-bold">{logs.length}</span> de <span className="text-primary font-bold">{total}</span>
                        </p>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setOffset(Math.max(0, offset - limit))}
                                disabled={offset === 0}
                                className="h-8 w-8 p-0"
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <span className="text-xs font-bold px-2">
                                Página {Math.floor(offset / limit) + 1}
                            </span>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setOffset(offset + limit)}
                                disabled={offset + limit >= total}
                                className="h-8 w-8 p-0"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export default AuditLogs;
