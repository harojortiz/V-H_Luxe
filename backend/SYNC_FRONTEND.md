# Sincronización Frontend-Backend

## Problema Identificado

El frontend está mostrando datos antiguos guardados en **localStorage** en lugar de los datos del backend (PostgreSQL).

**Datos en la base de datos:**
- Juan Pérez
- María García

**Datos mostrados en el frontend:**
- Prueba 1
- Edwin Lopez
- Jhoeykol Stieven
- jahan
- Harold Ortiz

## Causa

El store de Zustand está configurado con persistencia en localStorage (`ventas-storage`). Cuando la aplicación carga, primero lee los datos del localStorage antes de hacer la petición al backend, y esos datos viejos se quedan en pantalla.

## Solución

### Opción 1: Limpiar localStorage manualmente (Rápido)

1. **Abre el navegador en `http://localhost:5173`**

2. **Abre las DevTools del navegador:**
   - Presiona `F12` o `Ctrl+Shift+I`

3. **Ve a la pestaña "Console"**

4. **Ejecuta este comando:**
   ```javascript
   localStorage.clear()
   ```

5. **Recarga la página:**
   - Presiona `F5` o `Ctrl+R`

6. **Verifica que ahora muestre los clientes del backend:**
   - Juan Pérez
   - María García

### Opción 2: Agregar botón de sincronización (Permanente)

Si quieres una solución más permanente, puedo agregar un botón en el frontend que permita sincronizar los datos con el backend y limpiar el cache local.

### Opción 3: Modificar el comportamiento de carga

Puedo modificar el store para que siempre priorice los datos del backend sobre los del localStorage al iniciar la aplicación.

## Verificación

Después de limpiar el localStorage, deberías ver:

1. **En la página de Clientes:**
   - Juan Pérez (+57 300 123 4567)
   - María García (+57 310 987 6543)

2. **En la consola del navegador (F12 → Console):**
   ```
   Clientes obtenidos: [Array con 2 clientes]
   ```

## Próximos Pasos Recomendados

1. **Limpia el localStorage** usando la Opción 1
2. **Verifica** que los datos del backend se muestren correctamente
3. **Crea nuevos clientes** desde el frontend para verificar que se guarden en PostgreSQL
4. **Opcional:** Te puedo implementar la Opción 2 o 3 si quieres evitar este problema en el futuro

## Comandos Útiles

### Ver datos en el backend (Prisma Studio)
```bash
cd d:/Harold/WEB/backend
npm run prisma:studio
```
Esto abre una interfaz web en `http://localhost:5555` donde puedes ver todos los datos de PostgreSQL.

### Verificar que el backend está respondiendo
Abre en el navegador: `http://localhost:3000/customers/findAll`

Deberías ver un JSON con los 2 clientes de la base de datos.
