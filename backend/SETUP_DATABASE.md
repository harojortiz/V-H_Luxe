# Configuración de PostgreSQL para Reloj Flow Backend

## ⚠️ Antes de continuar

Necesitas tener PostgreSQL instalado y corriendo en tu sistema.

## 📥 Instalación de PostgreSQL

### Windows

1. **Descargar PostgreSQL:**
   - Ve a https://www.postgresql.org/download/windows/
   - Descarga el instalador de PostgreSQL (versión 14 o superior)

2. **Instalar:**
   - Ejecuta el instalador
   - Durante la instalación, anota la contraseña que configures para el usuario `postgres`
   - Puerto por defecto: 5432

3. **Verificar instalación:**
   ```bash
   psql --version
   ```

## 🔧 Configuración de la Base de Datos

### Opción 1: Usar pgAdmin (Interfaz Gráfica)

1. Abre pgAdmin (se instaló con PostgreSQL)
2. Conéctate al servidor local
3. Click derecho en "Databases" → "Create" → "Database"
4. Nombre: `reloj_flow_db`
5. Click en "Save"

### Opción 2: Usar línea de comandos

1. **Abrir terminal de PostgreSQL:**
   ```bash
   psql -U postgres
   ```
   (Te pedirá la contraseña que configuraste durante la instalación)

2. **Crear la base de datos:**
   ```sql
   CREATE DATABASE reloj_flow_db;
   ```

3. **Verificar que se creó:**
   ```sql
   \l
   ```

4. **Salir:**
   ```sql
   \q
   ```

## 🔑 Configurar el archivo .env

1. **Edita el archivo `.env` en la carpeta `backend`**

2. **Actualiza la variable `DATABASE_URL` con tus credenciales:**
   ```
   DATABASE_URL="postgresql://postgres:TU_CONTRASEÑA@localhost:5432/reloj_flow_db?schema=public"
   ```
   
   Reemplaza `TU_CONTRASEÑA` con la contraseña que configuraste para el usuario `postgres`.

## ✅ Ejecutar Migraciones

Una vez que PostgreSQL esté corriendo y la base de datos creada:

1. **Ejecutar migraciones:**
   ```bash
   npm run prisma:migrate
   ```

2. **Poblar con datos iniciales:**
   ```bash
   npm run db:seed
   ```

3. **Iniciar el servidor:**
   ```bash
   npm run dev
   ```

## 🔍 Verificar que todo funciona

1. El servidor debería iniciar en `http://localhost:3000`
2. Visita `http://localhost:3000/health` en tu navegador
3. Deberías ver: `{"status":"ok","timestamp":"..."}`

## 🛠️ Solución de Problemas

### Error: "Connection refused"
- PostgreSQL no está corriendo
- Solución: Inicia el servicio de PostgreSQL desde "Servicios" de Windows

### Error: "password authentication failed"
- La contraseña en `.env` no es correcta
- Solución: Verifica la contraseña del usuario `postgres`

### Error: "database does not exist"
- La base de datos no fue creada
- Solución: Crea la base de datos usando pgAdmin o psql

## 📊 Ver los datos (Opcional)

Para ver y editar los datos de forma visual:

```bash
npm run prisma:studio
```

Esto abrirá una interfaz web en `http://localhost:5555`

## 🔄 Próximos Pasos

Una vez que el backend esté corriendo:

1. Mantén el backend corriendo en una terminal
2. En otra terminal, inicia el frontend:
   ```bash
   cd ../reloj-flow
   npm run dev
   ```
3. El frontend debería conectarse automáticamente al backend
