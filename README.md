# LAZARIS · Base visual para aprender paso a paso

Esta entrega muestra directamente el login y conserva las carpetas, componentes y estilos del proyecto.

## Estado inicial

- `src/conexion/conexion.ts`: completamente vacío.
- `src/auth/sesion.ts`: completamente vacío.
- `src/routes/AppRoutes.tsx`: completamente vacío.
- `src/App.tsx`: muestra `<Login />`; las importaciones de las rutas y el bloque `<BrowserRouter>` están comentados.
- `src/pages/Login/Login.tsx`: conserva el diseño, los campos y el botón para mostrar u ocultar la contraseña. El formulario solo evita la recarga; no envía datos ni inicia sesión.
- `Layout`, `Header` e `Inicio`: conservan su estructura visual sin depender de `sesion.ts`. El perfil contiene textos de ejemplo. Por ahora estos componentes no se muestran.
- Las dependencias originales se conservan para utilizarlas en las siguientes etapas.

## Ejecutar

Extrae el ZIP en una carpeta nueva y abre en VS Code la carpeta que contiene `package.json`. Desde su terminal ejecuta:

```powershell
npm ci
npm run dev -- --port 5173 --strictPort
```

Abre http://localhost:5173/. Para ver esta base visual no necesitas iniciar el backend. Puedes escribir en los campos y mostrar u ocultar la contraseña. Pulsar Ingresar no debe enviar peticiones ni cambiar de pantalla.

## Orden de construcción

1. `conexion.ts`: dirección del backend y función común para enviar peticiones HTTP.
2. `sesion.ts`: operaciones de autenticación y consulta del usuario.
3. `Login.tsx`: captura de campos y envío del formulario.
4. `AppRoutes.tsx`: estado de sesión y selección de páginas.
5. `Layout`, `Header` e `Inicio`: entrega y visualización de los datos del usuario.
6. `App.tsx`: activación del router y prueba del recorrido completo.

El código de cada etapa se incorporará durante la explicación. Los tres archivos indicados se entregan vacíos a propósito.
