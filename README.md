# Nexus Vault · Venejugos
## Aplicación web local independiente — versión 2.0

HTML5, CSS y JavaScript nativos. Servidor Node.js con módulos estándar. No necesita npm install, servicios de ChatGPT, cuentas externas, base de datos en la nube ni librerías de terceros. La aplicación no tiene telemetría ni solicitudes de red externas. Google Authenticator se vincula mediante TOTP local (RFC 6238, SHA-1, seis dígitos, 30 segundos); no se integra con la cuenta de Google.

## Actualizar desde la versión 1.0
1. Descarga una copia cifrada en Seguridad y verifica que conservas la frase maestra, el Authenticator y los códigos de recuperación. Bloquea la aplicación y detén la versión anterior.
2. Descomprime esta versión en una carpeta nueva. Antes de iniciarla, crea allí la carpeta `data` y copia el archivo anterior `data/vault.enc.json` con ese mismo nombre. Conserva el original en un lugar protegido.
3. Inicia la versión 2.0. Si aparece «Crear bóveda local» en vez del formulario de desbloqueo, detente y comprueba la ubicación de la copia.
4. Selecciona Gerencia y usa tus factores anteriores. Los registros existentes quedan en el panel privado de Gerencia. Verifica los datos antes de crear accesos. Usa únicamente la versión nueva con el archivo actualizado. La versión anterior desconoce los departamentos y puede eliminar sus datos al guardar.

## Gerencia y departamentos
- En una instalación nueva, la primera configuración corresponde a Gerencia. Elige la frase maestra en un equipo de confianza.
- En **Gerencia → Departamentos**, selecciona **Crear acceso** en Ventas, Cobranzas, Compras, Almacén o Recursos Humanos. Usa una contraseña exclusiva de 16 a 256 caracteres y un código de Gerencia aún sin usar. Espera al siguiente código si ya usaste el actual.
- El acceso queda creado al guardar. Registra la clave de configuración mostrada una sola vez en el Authenticator del responsable del área, en modo basado en tiempo. Transmite la contraseña por separado. Cierra sesión y prueba el ingreso seleccionando el departamento.
- Cada área administra sus registros de Nexus, correos, GitHub y tokens. Gerencia puede abrir cualquier área configurada. La barra superior identifica la sesión y el encabezado indica el área actual. En el panel gerencial usa **Abrir panel** en Gerencia para volver a sus registros privados.
- **Cambiar clave** conserva las credenciales guardadas y el Authenticator del área. Marca **Reemplazar también el Authenticator** al cambiar de responsable o perder el dispositivo. Este procedimiento cambia el acceso al panel local. Las contraseñas y tokens de los servicios externos se cambian en cada servicio.
- Solo Gerencia descarga respaldos completos y dispone de códigos de recuperación. Cada área tiene su propio cifrado. La bóveda maestra conserva las claves de descifrado para que Gerencia pueda administrar los paneles. Un respaldo anterior retiene las credenciales vigentes cuando se creó.
- Cierra sesión antes de entregar el equipo. Si varias personas tienen acceso a los archivos o permisos de administrador del sistema, pueden copiar, sustituir o borrar los datos. Mantén protegida la carpeta de instalación. No es un servidor para acceso simultáneo por red.

## Windows
1. Descomprime este ZIP en una carpeta **privada** de tu equipo, no en un directorio público o sincronizado.
2. Si no tienes Node.js, instala Node.js **20 o superior** desde su sitio oficial (https://nodejs.org/). No es necesario instalar paquetes.
3. Ejecuta `INICIAR.bat`. Si el navegador no se abre, visita `http://127.0.0.1:8787/`.
4. Mantén abierta la ventana del servidor. Para detenerlo, bloquea primero la bóveda y presiona Ctrl+C en esa ventana.

macOS/Linux: ejecuta `./INICIAR.sh` (o `node server.js`) desde la carpeta y abre el mismo URL. No uses `file://`; la verificación y el almacenamiento los realiza el servidor local.

## Primer inicio y Google Authenticator
1. Presiona **Crear bóveda local**.
2. En la app Google Authenticator de tu teléfono, selecciona agregar una cuenta e introducir una clave de configuración manualmente. Nombre: Nexus Vault · Venejugos. Tipo: basada en tiempo.
3. Copia la clave aleatoria mostrada por el portal. No la compartas ni la guardes en un lugar accesible a terceros.
4. Define una frase maestra nueva (mínimo 16 caracteres, máximo 256), preferiblemente larga, única y de alta entropía. Confirma la frase.
5. Introduce el código de seis dígitos vigente y pulsa **Configurar y desbloquear**.
6. Guarda los ocho códigos de recuperación en un lugar seguro y separado. No se mostrarán de nuevo.
7. Si tras bloquear la bóveda intentas desbloquearla con el mismo código temporal, espera al siguiente: se rechaza la reutilización.

No hay una contraseña predeterminada incluida en ningún archivo: no guardes ni reutilices claves compartidas por chat.

## Funciones
- Categorías de claves de Nexus, correos, GitHub y tokens de GitHub.
- Creación, edición, eliminación, búsqueda y favoritos.
- Claves y tokens ocultos por defecto; revelar durante 30 segundos o copiar con un botón. El portapapeles del sistema puede conservar la información copiada: límpialo cuando termines.
- Generador local de contraseñas aleatorias de 24 caracteres (no genera tokens de GitHub; estos se crean en GitHub y pueden almacenarse aquí).
- Bloqueo manual, vencimiento de sesión a los 15 minutos sin solicitudes autenticadas y límite absoluto de ocho horas.
- Segundo factor obligatorio. Como Gerencia, en **Seguridad** puedes cambiar el dispositivo Authenticator usando la frase maestra y un código nuevo del dispositivo anterior o un código de recuperación aún no utilizado. Al completar la vinculación nueva, los códigos de recuperación anteriores dejan de ser válidos.

## Respaldo y restauración
El archivo `data/vault.enc.json` contiene la bóveda cifrada, incluyendo sus metadatos, notas y material de autenticación. **No lo borres.** Pulsa **Seguridad → Descargar copia cifrada** para guardarlo en otro medio con acceso controlado. Conserva los códigos de recuperación por separado.

Restauración manual: bloquea la bóveda, detén el servidor, conserva una copia del archivo actual y reemplaza `data/vault.enc.json` por el respaldo cifrado (renómbralo exactamente así). Vuelve a iniciar el servidor. Necesitarás la frase maestra y el Authenticator que correspondían a ese respaldo, o un código de recuperación válido para esa copia. Una copia antigua puede restaurar códigos anteriormente consumidos y datos antiguos; mantenla protegida.

Si pierdes la frase maestra o el dispositivo junto con todos los códigos de recuperación, no hay una función de recuperación administrativa. No existe un servicio de restablecimiento ni una puerta trasera. Una copia cifrada no sustituye tus factores.

## Alcance de seguridad
- AES-256-GCM, sal aleatoria, nonce nuevo para cada escritura y derivación scrypt (N=131072, r=8, p=1). Escritura atómica. No se guarda la frase maestra.
- Las sesiones se validan en el servidor; cookie HttpOnly/SameSite Strict, token CSRF, validación de origen y host, política CSP restrictiva, límite de intentos y rechazo de reutilización de códigos TOTP.
- Solo escucha en **127.0.0.1**, por HTTP de loopback. No expongas el puerto a Internet, no cambies el enlace de escucha a 0.0.0.0, no lo publiques como sitio estático, no lo subas a GitHub con la carpeta de datos.
- Una sesión activa por instalación. Cada departamento comparte un acceso, sin identificación individual ni auditoría por empleado. La interfaz toma como referencia la captura NEXUS de Venejugos.
- El segundo factor protege el inicio de sesión de la aplicación; una persona que robe el archivo cifrado puede realizar intentos offline contra la frase maestra. El TOTP no agrega entropía a su cifrado. Un atacante que controle tu equipo, navegador, proceso o portapapeles podría acceder a secretos ya desbloqueados.
- Este código no ha pasado una auditoría de seguridad independiente. Antes de guardar contraseñas o tokens empresariales reales, prueba con datos ficticios y solicita una revisión profesional; para uso corporativo compartido, considera integrar un gestor de bóvedas auditado y un backend multiusuario con HTTPS y controles de acceso.
- Si se usa Google Authenticator sin iniciar sesión en Google, no es necesario sincronizar su secreto con Google para usar TOTP.

## Pruebas automáticas
Desde la carpeta, ejecuta `node test.js`. El test crea un directorio temporal con claves ficticias, valida los vectores RFC 6238, protección de inicio de sesión, CSRF, cifrado en disco, persistencia tras reiniciar, CRUD, respaldos, códigos de recuperación, cambio de dispositivo y bloqueo. No utiliza los archivos de tu bóveda.
