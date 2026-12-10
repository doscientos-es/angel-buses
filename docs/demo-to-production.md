# Pasar de demo a producción

No migrar las muestras ni activar los simuladores en producción. La demo y los proyectos de prueba y producción deben ser entornos distintos.

| Pantalla / acción | Hoy | Sustitución tras validar el proyecto | Permisos y prueba de salida |
| --- | --- | --- | --- |
| Sesión y roles | Seis cuentas predefinidas y sesión local; áreas y acciones habilitadas por rol | Sustituir el adaptador de sesión por Supabase Auth y membresías por empresa | Validar desde el servidor cada acceso; revocar sesión y cubrir escalada de permisos |
| Solicitudes y extracción | Fixtures; `IntakeAssistant` local; campos editables | Adaptador de entrada por canal con ID idempotente y proveedor IA en servidor | Oficina revisa; importar dos veces no duplica; ningún borrador se envía sin aprobación |
| Presupuesto y reserva | Transición local con una referencia y seguimiento de ejemplo | Repositorio Supabase, operaciones transaccionales y snapshot de tarifa | RLS por empresa; cambios, aceptación y pagos autorizados; reintentos no duplican |
| Asignación y portal | Capacidad y conflicto; publicación humana; vista del conductor de ejemplo | RPC atómica y autorización Auth; vista móvil de publicaciones propias | Tráfico asigna/publica; conductor solo lee lo suyo; probar dos asignaciones concurrentes |
| Facturación | Documentos identificados como demo y CSV local | Integración contable y estrategia fiscal tras confirmar accesos, formato y modelo | Finanzas emite; sin duplicados al reintentar; factura emitida no se edita |
| Persistencia | `localWorkspace` con clave versionada | Repositorio remoto asíncrono y TanStack Query sobre Supabase; no reutilizar la caché local como autoridad | Validar esquema, membresía, RLS y pruebas de acceso cruzado; no copiar fixtures a producción |

Antes de incorporar Supabase, confirmar roles reales, reglas de tarifa, exportación de Volcano/ContaSOL y necesidad de adjuntos. Si hay adjuntos, evaluar Doscientos Files con un bucket privado. La interfaz y las reglas puras se mantienen; la capa de aplicación para el remoto debe esperar a la confirmación del servidor antes de enseñar éxito.
