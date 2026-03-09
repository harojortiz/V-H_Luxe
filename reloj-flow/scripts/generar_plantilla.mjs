import * as XLSX from 'xlsx';
import { writeFile } from 'xlsx';
import path from 'path';
import os from 'os';

const productos = [
    { REF: 'INV-001', Nombre: 'Invicta Pro Diver Negro', 'Categoría ID': 'relojes', 'Costo Base': 350000, 'Precio Sugerido': 620000, Stock: 5, 'Stock Mínimo': 2 },
    { REF: 'INV-002', Nombre: 'Invicta Pro Diver Dorado', 'Categoría ID': 'relojes', 'Costo Base': 380000, 'Precio Sugerido': 680000, Stock: 3, 'Stock Mínimo': 1 },
    { REF: 'CAS-001', Nombre: 'Casio G-Shock GA-2100', 'Categoría ID': 'relojes', 'Costo Base': 280000, 'Precio Sugerido': 450000, Stock: 8, 'Stock Mínimo': 3 },
    { REF: 'CAS-002', Nombre: 'Casio Edifice EFR-539', 'Categoría ID': 'relojes', 'Costo Base': 320000, 'Precio Sugerido': 540000, Stock: 6, 'Stock Mínimo': 2 },
    { REF: 'SEI-001', Nombre: 'Seiko 5 Sports SRPH', 'Categoría ID': 'relojes', 'Costo Base': 420000, 'Precio Sugerido': 750000, Stock: 7, 'Stock Mínimo': 2 },
    { REF: 'JOY-001', Nombre: 'Collar Cadena Oro 18k', 'Categoría ID': 'joyas', 'Costo Base': 800000, 'Precio Sugerido': 1400000, Stock: 4, 'Stock Mínimo': 1 },
    { REF: 'JOY-002', Nombre: 'Pulsera Plata 925 Clasica', 'Categoría ID': 'joyas', 'Costo Base': 120000, 'Precio Sugerido': 220000, Stock: 12, 'Stock Mínimo': 4 },
    { REF: 'JOY-003', Nombre: 'Anillo Compromiso Oro Blanco', 'Categoría ID': 'joyas', 'Costo Base': 1200000, 'Precio Sugerido': 2200000, Stock: 2, 'Stock Mínimo': 1 },
    { REF: 'ACC-001', Nombre: 'Estuche Cuero Premium', 'Categoría ID': 'otros', 'Costo Base': 45000, 'Precio Sugerido': 85000, Stock: 20, 'Stock Mínimo': 5 },
    { REF: 'ACC-002', Nombre: 'Correa NATO Nylon Bicolor', 'Categoría ID': 'otros', 'Costo Base': 25000, 'Precio Sugerido': 55000, Stock: 30, 'Stock Mínimo': 8 },
];

const ws = XLSX.utils.json_to_sheet(productos);
ws['!cols'] = [{ wch: 12 }, { wch: 35 }, { wch: 15 }, { wch: 15 }, { wch: 18 }, { wch: 8 }, { wch: 15 }];

const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, 'Productos V&H Luxe');

const outputPath = path.join(os.homedir(), 'Desktop', 'plantilla_productos.xlsx');
XLSX.writeFile(wb, outputPath);

console.log('✅ Archivo generado en tu Escritorio: plantilla_productos.xlsx');
console.log('');
console.log('IDs de categoría disponibles:');
console.log('  relojes → Relojes de lujo y accesorios');
console.log('  joyas   → Anillos, collares, pulseras');
console.log('  otros   → Accesorios y otros');
