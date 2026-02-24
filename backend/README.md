# Reloj Flow - Backend API

Backend API para el sistema de gestión de ventas de relojes y joyas.

## 🚀 Stack Tecnológico

- **Runtime:** Node.js con TypeScript
- **Framework:** Express.js
- **Base de Datos:** PostgreSQL
- **ORM:** Prisma
- **Validación:** Zod
- **CORS:** Habilitado para desarrollo local

## 📋 Requisitos Previos

- Node.js 18+ instalado
- PostgreSQL instalado y corriendo
- npm o yarn

## 🔧 Instalación

1. **Instalar dependencias:**
   ```bash
   npm install
   ```

2. **Configurar variables de entorno:**
   
   Copia el archivo `.env.example` a `.env` y configura tu base de datos:
   ```bash
   cp .env.example .env
   ```
   
   Edita el archivo `.env` y actualiza la URL de tu base de datos PostgreSQL:
   ```
   DATABASE_URL="postgresql://usuario:password@localhost:5432/reloj_flow_db?schema=public"
   ```

3. **Generar el cliente de Prisma:**
   ```bash
   npm run prisma:generate
   ```

4. **Ejecutar migraciones de base de datos:**
   ```bash
   npm run prisma:migrate
   ```

5. **Poblar la base de datos con datos iniciales:**
   ```bash
   npm run db:seed
   ```

## 🏃 Ejecución

### Modo Desarrollo
```bash
npm run dev
```
El servidor iniciará en `http://localhost:3000`

### Modo Producción
```bash
npm run build
npm start
```

## 📚 API Endpoints

### Health Check
- `GET /` - Información de la API
- `GET /health` - Estado del servidor

### Clientes (Customers)
- `GET /customers/findAll` - Obtener todos los clientes
- `GET /customers/:id` - Obtener un cliente por ID
- `POST /customers` - Crear nuevo cliente
- `PUT /customers/:id` - Actualizar cliente
- `DELETE /customers/:id` - Eliminar cliente

**Ejemplo de creación de cliente:**
```json
{
  "name": "Juan Pérez",
  "phone": "+57 300 123 4567",
  "documento": "1234567890",
  "email": "juan@example.com",
  "direccion": "Calle 123 #45-67"
}
```

### Productos (Products)
- `GET /products` - Obtener todos los productos
- `GET /products/:id` - Obtener un producto por ID
- `POST /products` - Crear nuevo producto
- `PUT /products/:id` - Actualizar producto
- `DELETE /products/:id` - Eliminar producto

**Ejemplo de creación de producto:**
```json
{
  "ref": "RLX-001",
  "nombre": "Rolex Submariner",
  "costoBase": 5000000,
  "precioSugerido": 8000000,
  "categoriaId": "relojes"
}
```

### Ventas (Sales)
- `GET /sales` - Obtener todas las ventas
- `GET /sales/:id` - Obtener una venta por ID
- `POST /sales` - Crear nueva venta
- `PUT /sales/:id` - Actualizar venta
- `DELETE /sales/:id` - Eliminar venta

**Ejemplo de creación de venta:**
```json
{
  "modeloId": "uuid-del-producto",
  "neto": 6722689,
  "iva19": 1277311,
  "total": 8000000,
  "cuota1": 4000000,
  "cuota2": 2000000,
  "deuda": 2000000,
  "venta": 8000000,
  "ganancias": 3000000,
  "clienteId": "uuid-del-cliente",
  "estado": "PARCIAL",
  "categoriaId": "relojes"
}
```

### Categorías (Categories)
- `GET /categories` - Obtener todas las categorías
- `GET /categories/:id` - Obtener una categoría por ID
- `POST /categories` - Crear nueva categoría
- `PUT /categories/:id` - Actualizar categoría
- `DELETE /categories/:id` - Eliminar categoría

## 🗄️ Base de Datos

### Ver datos con Prisma Studio
```bash
npm run prisma:studio
```
Esto abrirá una interfaz web en `http://localhost:5555` para visualizar y editar datos.

### Crear nueva migración
```bash
npx prisma migrate dev --name nombre_de_migracion
```

## 🔍 Estructura del Proyecto

```
backend/
├── prisma/
│   ├── schema.prisma      # Esquema de base de datos
│   └── seed.ts            # Datos iniciales
├── src/
│   ├── controllers/       # Lógica de negocio
│   ├── routes/            # Definición de rutas
│   ├── schemas/           # Validación con Zod
│   ├── middleware/        # Middleware de Express
│   ├── lib/               # Utilidades (Prisma client)
│   └── index.ts           # Punto de entrada
├── .env                   # Variables de entorno
├── package.json
└── tsconfig.json
```

## 🔐 Estados de Venta

- `PAGADA` - Venta completamente pagada
- `PARCIAL` - Venta parcialmente pagada
- `DEUDA` - Venta con deuda pendiente

## 🛠️ Scripts Disponibles

- `npm run dev` - Iniciar en modo desarrollo con hot reload
- `npm run build` - Compilar TypeScript a JavaScript
- `npm start` - Iniciar servidor de producción
- `npm run prisma:generate` - Generar cliente de Prisma
- `npm run prisma:migrate` - Ejecutar migraciones
- `npm run prisma:studio` - Abrir Prisma Studio
- `npm run db:seed` - Poblar base de datos con datos iniciales

## 🌐 CORS

El servidor está configurado para aceptar peticiones desde:
- `http://localhost:5173` (Vite dev server)
- `http://localhost:5174`
- `http://localhost:3000`

## 📝 Notas

- Todos los IDs son UUIDs generados automáticamente
- Las fechas se manejan en formato ISO 8601
- Los errores de validación retornan código 400 con detalles
- Los registros no encontrados retornan código 404
- Los registros duplicados retornan código 409

## 🤝 Integración con Frontend

El frontend debe configurar la variable de entorno:
```
VITE_API_URL=http://localhost:3000
```

## 📄 Licencia

ISC
