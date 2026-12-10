# Torres Bus · Demo offline

**Para enseñar:** abre `demo/Torres-Bus.html` con doble clic. Es un solo archivo con código, iconos, estilos y fuentes. No necesita internet, cuenta ni servidor. Los cambios se guardan en el almacenamiento local de ese navegador. Si cambias de navegador o de ubicación del archivo, puede empezar una sesión nueva.

## Recorrido de la reunión

1. En **Elige tu cuenta**, entra como **Alicia Moreno (Administración)**. En **Solicitudes → Institut Montclar (TB-0261):** pulsa **Extraer datos con IA**, revisa los datos y guarda el presupuesto. Puedes imprimirlo o guardarlo como PDF.
2. **Registrar envío → Confirmar reserva.** Se mantiene TB-0261, queda constancia en el historial y se retira el seguimiento. Puedes registrar un pago externo de ejemplo.
3. **Abrir en Tráfico → Sugerir asignación → Guardar asignación → Publicar al conductor.** Se controlan plazas y solapes de vehículo o conductor. La vista del conductor no muestra servicios reservados o sin publicar.
4. **Abrir en Facturación → Preparar factura.** Genera un documento local único o un anticipo y saldo; puedes imprimir a PDF y descargar un CSV local. No se envían datos a ningún tercero.

Usa **Restaurar datos de ejemplo** en la barra lateral desde escritorio para volver a los ejemplos originales.

## Desarrollo

Requiere Node 22.18+ y pnpm.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm build
```

- `pnpm dev` abre TanStack Start en loopback (sin servicios de producto).
- `pnpm build` construye TanStack Start en modo SPA y genera el HTML autónomo.
- `pnpm build:offline` vuelve a empaquetar el HTML una vez generado el árbol de rutas.
- `pnpm build:vercel` genera `dist-vercel/index.html`; Vercel publica ese HTML estático para las rutas de la demo. Se mantiene el archivo portable con rutas hash al abrirlo de forma local.
- `pnpm typecheck`, `pnpm lint`, `pnpm test` comprueban código y reglas del flujo.
- No hay variables de entorno. El selector de cuentas guarda una sesión local y controla áreas y acciones; es una simulación, no autenticación de producción. No se usan datos o documentos del CRM en la demo.

## Arquitectura

React, TypeScript, TanStack Start/Router, Tailwind y [Doscientos UI](https://ui.doscientos.es). Se aplican las reglas compartidas de [Doscientos Configs](https://github.com/doscientos-es/configs). No se instalan Auth, Files, Supabase ni billing: no hacen falta para este recorrido sin backend. En producción se validarán los módulos y el modelo de permisos antes de enchufar servicios reales.

Las rutas componen las pantallas; `src/features/operations/domain` contiene las reglas reutilizables; `application` contiene las transiciones y coordinación. Persistencia local y extracción simulada viven en `infrastructure`. El HTML autónomo comparte rutas, reglas y pantallas con Start, con historial hash y sin servidor. Consulta [la transición a producción](docs/demo-to-production.md).
