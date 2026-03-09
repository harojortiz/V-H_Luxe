import React, { useState, useRef } from "react";
import * as XLSX from "xlsx";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { UploadCloud, FileType, Download, Loader2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface BulkImportDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    entityName: string;
    description: string;
    onImport: (data: Record<string, string | number | null | undefined>[]) => Promise<void>;
    expectedColumns: string[];
    templateFileName: string;
}

export function BulkImportDialog({
    open,
    onOpenChange,
    entityName,
    description,
    onImport,
    expectedColumns,
    templateFileName
}: BulkImportDialogProps) {
    const [isDragOver, setIsDragOver] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [isImporting, setIsImporting] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(false);
        const droppedFile = e.dataTransfer.files[0];
        if (validateFile(droppedFile)) {
            setFile(droppedFile);
        }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile && validateFile(selectedFile)) {
            setFile(selectedFile);
        }
    };

    const validateFile = (file: File) => {
        const validExtensions = ['.xlsx', '.xls', '.csv'];
        const isValid = validExtensions.some(ext => file.name.toLowerCase().endsWith(ext));
        if (!isValid) {
            toast.error("Formato no válido. Sube un archivo Excel (.xlsx, .xls) o CSV.");
        }
        return isValid;
    };

    const downloadTemplate = () => {
        const wsData = [expectedColumns];
        const ws = XLSX.utils.aoa_to_sheet(wsData);

        // Ajustar anchos
        ws['!cols'] = expectedColumns.map(() => ({ wch: 20 }));

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Plantilla');

        XLSX.writeFile(wb, `${templateFileName}.xlsx`);
    };

    const parseExcel = async (file: File): Promise<Record<string, string | number | null | undefined>[]> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = new Uint8Array(e.target?.result as ArrayBuffer);
                    const workbook = XLSX.read(data, { type: 'array' });
                    const firstSheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[firstSheetName];
                    const json = XLSX.utils.sheet_to_json<Record<string, string | number | null | undefined>>(worksheet, { defval: null });
                    resolve(json);
                } catch (error) {
                    reject(new Error("No se pudo leer el archivo Excel. Asegúrate de que no esté dañado."));
                }
            };
            reader.onerror = () => reject(new Error("Error de lectura del archivo."));
            reader.readAsArrayBuffer(file);
        });
    };

    const handleProcessImport = async () => {
        if (!file) return;

        setIsImporting(true);
        try {
            const data = await parseExcel(file);

            // Validacion basica de filas vacias
            if (data.length === 0) {
                throw new Error("El archivo está vacío o no tiene filas válidas.");
            }

            // Validar columnas
            const fileKeys = Object.keys(data[0]);
            const missingColumns = expectedColumns.filter(col => !fileKeys.includes(col));
            if (missingColumns.length > 0) {
                throw new Error(`Faltan las siguientes columnas requeridas: ${missingColumns.join(', ')}`);
            }

            await onImport(data);

            toast.success(`Importación exitosa.`);
            setFile(null);
            onOpenChange(false);

        } catch (error: unknown) {
            const err = error as Error;
            console.error("Error al procesar archivo", err);
            toast.error(err.message || "Error procesando el archivo. Revisa el formato.");
        } finally {
            setIsImporting(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    const handleDismiss = () => {
        setFile(null);
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={handleDismiss}>
            <DialogContent className="sm:max-w-md p-0 overflow-hidden bg-background/60 backdrop-blur-xl border-white/10 shadow-2xl">
                <div className="relative px-8 pt-8 pb-6 bg-gradient-to-br from-accent/15 via-amber-500/5 to-transparent border-b border-border/50">
                    <div className="flex items-center gap-4 relative z-10">
                        <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center text-accent shadow-lg shadow-accent/20">
                            <UploadCloud className="w-6 h-6" />
                        </div>
                        <div>
                            <DialogTitle className="text-xl font-bold">Importar {entityName}</DialogTitle>
                            <DialogDescription className="text-xs uppercase tracking-widest text-muted-foreground/80 font-bold mt-1">
                                Carga masiva mediante archivo
                            </DialogDescription>
                        </div>
                    </div>
                </div>

                <div className="px-8 pb-8 space-y-6 pt-6">
                    <p className="text-sm text-muted-foreground font-medium">
                        {description}
                    </p>

                    <Button
                        variant="secondary"
                        className="w-full text-xs font-bold uppercase tracking-widest h-10 bg-accent/10 text-accent hover:bg-accent/20 border border-accent/20"
                        onClick={downloadTemplate}
                        type="button"
                    >
                        <Download className="w-4 h-4 mr-2" />
                        Descargar Plantilla Base
                    </Button>

                    <div
                        className={cn(
                            "border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer relative overflow-hidden group",
                            isDragOver ? "border-accent bg-accent/5 scale-[1.02]" : "border-white/10 bg-white/5 hover:border-accent/40",
                            file ? "bg-accent/5 border-accent/40" : ""
                        )}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        onClick={() => !file && fileInputRef.current?.click()}
                    >
                        <div className="absolute inset-0 bg-gradient-to-br from-accent/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

                        {file ? (
                            <div className="flex flex-col items-center gap-3 relative z-10">
                                <FileType className="w-12 h-12 text-accent" />
                                <div>
                                    <p className="text-sm font-bold text-foreground truncate max-w-[200px]">{file.name}</p>
                                    <p className="text-[10px] text-muted-foreground font-mono uppercase">
                                        {(file.size / 1024).toFixed(1)} KB
                                    </p>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => { e.stopPropagation(); setFile(null); }}
                                    className="text-xs text-destructive hover:text-destructive hover:bg-destructive/10 mt-2 h-8"
                                    type="button"
                                >
                                    Elegir otro archivo
                                </Button>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center gap-3 relative z-10 pointer-events-none">
                                <div className="w-16 h-16 rounded-full bg-background/80 border border-border flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                                    <UploadCloud className="w-8 h-8 text-accent/80 group-hover:text-accent transition-colors" />
                                </div>
                                <div>
                                    <p className="text-sm font-bold">Arrastra tu archivo aquí</p>
                                    <p className="text-xs text-muted-foreground mt-1">o haz clic para explorar</p>
                                </div>
                                <div className="flex items-center gap-1.5 mt-2 bg-yellow-500/10 text-yellow-600 px-3 py-1.5 rounded-lg border border-yellow-500/20 text-[10px] uppercase font-bold tracking-wider">
                                    <Info className="w-3.5 h-3.5" />
                                    <span>Requisito: Plantilla descargada</span>
                                </div>
                            </div>
                        )}
                    </div>

                    <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        accept=".xlsx,.xls,.csv"
                        onChange={handleFileSelect}
                    />

                    <DialogFooter className="flex gap-3 pt-4 sm:justify-end">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={handleDismiss}
                            disabled={isImporting}
                            className="text-xs font-bold uppercase tracking-widest text-muted-foreground"
                        >
                            Cerrar
                        </Button>
                        <Button
                            onClick={handleProcessImport}
                            disabled={!file || isImporting}
                            type="button"
                            className={cn(
                                "font-black tracking-widest text-xs uppercase px-8 h-10 transition-all shadow-xl",
                                file && !isImporting ? "bg-accent hover:bg-accent/90 text-white shadow-accent/20" : ""
                            )}
                        >
                            {isImporting ? (
                                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Procesando</>
                            ) : (
                                "Comenzar Importación"
                            )}
                        </Button>
                    </DialogFooter>
                </div>
            </DialogContent>
        </Dialog>
    );
}
