# NEXUS · Acceso web

Esta rama contiene una versión de prueba para acceso desde varios equipos. El sitio se publica como un Cloudflare Worker conectado a GitHub. El personal abre la dirección HTTPS del Worker. Los archivos de la instalación local siguen en el repositorio para mantener la versión anterior.

## Archivos de esta versión

- `portal/` contiene la interfaz de la bóveda y el cifrado en el navegador.
- `worker.mjs` sirve la interfaz y comunica las solicitudes de la aplicación con el servicio de Google Apps Script.
- `wrangler.jsonc` configura el Worker. Solo se sirven los recursos de `portal/` permitidos por el programa.

## Preparación

Conecta únicamente este repositorio en Workers & Pages. Usa el nombre `nexus-venejugos`, rama de producción `portal-web`, directorio raíz del repositorio y comando de despliegue `npx wrangler deploy`. Deja el comando de compilación vacío. Desactiva las vistas previas de otras ramas. Revisa los cambios antes de incorporarlos a la rama asociada al Worker.

Gerencia conserva la configuración y el código de Google por separado. Agrega `NEXUS_CONFIG` como secreto de ejecución del Worker y sigue la guía interna. Un despliegue sin configurar debe mostrar N501. No compartas enlaces internos, capturas de la bóveda, archivos de configuración, tokens ni claves en GitHub.

## Límites de la prueba

La autenticación requiere Firebase y el segundo factor. Apps Script valida identidad y permisos en cada operación protegida. Los datos se cifran en el navegador antes de guardarlos en Firestore. El servidor y el intermediario HTTPS procesan información sensible durante la sesión, incluidas claves de registro. Limita la administración a personal autorizado.

Antes de habilitar datos reales, valida con cuentas y registros de prueba el acceso desde equipos distintos, el cierre y el aislamiento de departamentos. Revisa con TI el dominio, el proveedor, las cuotas, la recuperación y los permisos. Evita reutilizar cuentas entre empleados.
