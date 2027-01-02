# Security Summary

Se realizó una auditoría integral y no destructiva de **S.A.Pe.V. (Sistema de Autogestión del Personal Voluntario)** tratándolo estrictamente como un sistema en producción con inscripciones reales.

## Preservación de Datos en Producción (Garantizado)

- **Cero operaciones destructivas ejecutadas:** no se eliminó, vació ni modificó ninguna inscripción, documento, mensaje, cuenta de autenticación, contraseña, rol ni regla de seguridad en Firebase.
- **Respaldo previo del código fuente:** se guardó una copia verificada (con sumas SHA-256) fuera del directorio web antes de aplicar cualquier cambio, en `/tmp/sapev-audit-backup-20270102/`.
- **Respaldo de los datos reales (acción recomendada para el propietario):** desde este entorno no existe acceso administrativo directo a la base de datos en la nube (las reglas bloquean el listado público, como corresponde). Para conocer el conteo exacto de inscripciones y generar un respaldo restaurable antes de cualquier migración futura, se recomienda ir a **Firebase Console → Firestore Database → `ai-studio-sapevfcyc-e4240e40-82d4-41fa-9eda-39fb455c3330` → Import/Export**.

## Arquitectura Real Verificada

- **Frontend / PWA:** aplicación de página única en HTML/JS vanilla (`index.html`, `sapev-firebase.js`, `sapev-portal.js`, `sapev-i18n.js`, `sapev-geo.js`, `sapev-flags.js`, `sw.js`, `manifest.webmanifest`).
- **Servidor local / vista previa:** Express `4.21.2` (`server.js`, puerto 3000) con cabeceras de seguridad y lista estricta de rutas.
- **Base de datos y autenticación:** **100 % Firebase (sin Supabase)**.
  - Proyecto: `encouraging-smile-dtpdm`
  - Base Firestore: `ai-studio-sapevfcyc-e4240e40-82d4-41fa-9eda-39fb455c3330`
  - Autenticación dual aislada: sesión `[DEFAULT]` (postulantes/voluntarios) y sesión `sapev-rh` (personal de RR. HH. y Administrador C1).
  - Archivos adjuntos: actualmente almacenados fragmentados en base64 dentro de Firestore (`applications/{appId}/files/{fileId}/chunks/*`). `storage.rules` ya está preparado para migración futura a Firebase Storage privado si se autoriza.
- **Relaciones principales:** `applications/{appCode}` vincula `ownerUid`/`ownerEmail`, `application_locks/uid_{uid}` y `application_locks/doc_{sha256}` evitan duplicados; subcolecciones `messages`, `history`, `sanctions`, `certifications`, `internal_notes` (solo RR. HH.), `merit_points`, `tasks` y `files`. Roles en `admins/{uid}`, `staff_uids/{uid}` y `volunteer_access/{uid}`. Datos públicos mínimos en `public_credentials/{appCode}`, `config/convocatoria` y `config/presence_summary`. Auditoría inmutable en `audit_logs/{logId}`.
- **Dependencias:** `express` (única dependencia de ejecución) registra **0 vulnerabilidades** en `bun audit`. Se detectaron 3 avisos moderados exclusivamente en herramientas de desarrollo/lint (`eslint` y `@firebase/eslint-plugin-security-rules`, vía `minimatch`), que no se envían al navegador ni al servidor.

## Hallazgos Clasificados

### ALTO

1. **Herramienta de borrado masivo expuesta en el panel de producción** — **Corregido**
   - El panel *«Limpiar datos de prueba (iniciar desde cero)»* seguía disponible en la interfaz de Administrador C1 (aunque pedía clave). En un sistema con personas reales inscriptas, representaba un riesgo grave de pérdida accidental.
   - **Mejora aplicada:** se bloqueó `wipeAllTestData()` en `sapev-firebase.js` salvo que exista una bandera explícita `allowDestructiveWipe: true` (ausente en producción) y se reemplazó el botón destructivo en `index.html` por un aviso de *«Protección de datos de producción»*.

2. **Encabezados HTTP de seguridad ignorados en GitHub Pages** — **Pendiente de decisión externa**
   - GitHub Pages (`conocimientoyciencias-rgb.github.io/sapev-fcyc/`) no aplica archivos `_headers` ni `firebase.json`. El `<meta>` de política de contenido en `index.html` protege parcialmente, pero cabeceras como HSTS, `X-Content-Type-Options`, `Permissions-Policy`, `COOP` y `CORP` no se emiten en GitHub Pages.
   - **Recomendación:** publicar los mismos archivos estáticos en **Firebase Hosting** o **Cloudflare Pages** (ambos en plan gratuito) manteniendo el mismo proyecto Firebase.

3. **Protección anti-bots (Firebase App Check) sin activar** — **Pendiente de configuración en consola**
   - El código ya integra soporte para App Check, pero `recaptchaSiteKey` está vacío en `firebase-applet-config.json`.
   - **Recomendación:** registrar una clave gratuita de reCAPTCHA v3 en Firebase Console y activar App Check en modo monitoreo antes de exigir cumplimiento obligatorio.

### MEDIO

4. **Service Worker guardaba scripts marcados como `no-store` y tenía versiones desalineadas** — **Corregido**
   - `sw.js` almacenaba en Cache Storage respuestas `200` de `sapev-firebase.js` e `index.html` pese a que el servidor envía `Cache-Control: no-store`, y precacheaba `sapev-i18n.js`/`sapev-portal.js` sin sus parámetros `?v=`.
   - **Mejora aplicada:** `sw.js` (`sapev-shell-v42`) omite `sapev-firebase.js`, respeta `Cache-Control: no-store` antes de escribir en caché y alinea las rutas precacheadas (`sapev-i18n.js?v=5` y `sapev-portal.js?v=14`).

5. **Validación de protocolo en el enlace QR editable por RR. HH.** — **Corregido y desplegado**
   - Al editar un legajo, `edit()` exige que `qrUrl` esté vacío o comience con `https://` o `http://`, y `firestore.rules` (desplegadas en producción) ahora rechaza esquemas ejecutables (`javascript:`, `data:`, `vbscript:`) sin bloquear registros históricos previos.

6. **Generación de códigos de postulación con generador no criptográfico y enumeración de credenciales QR** — **Parcialmente corregido**
   - **Mejora aplicada:** los **nuevos** códigos `SAPEV-XXXXXX` ahora se generan con `crypto.getRandomValues` manteniendo el formato exacto compatible con todos los registros existentes.
   - **Recomendación futura (requiere autorización):** `public_credentials/{appId}` impide el listado masivo, pero permite consulta individual sin sesión por código para validar QR. Si se desea impedir búsquedas por fuerza bruta, conviene evaluar códigos más largos o un identificador opaco únicamente para nuevas credenciales.

7. **Consulta innecesaria a `test/connection` en cada carga** — **Corregido**
   - `sapev-firebase.js` consultaba un documento `test/connection` siempre denegado por las reglas, generando errores de permisos y ruido de red al iniciar. Se eliminó la llamada; la conectividad se valida con las lecturas públicas legítimas (`config/convocatoria` y `config/presence_summary`).

8. **Condición de carrera en contadores sociales, atomicidad de reacciones y marcas de tiempo** — **Corregido y desplegado**
   - `addSocialComment`, `deleteSocialComment` y `toggleSocialReaction` ahora utilizan incrementos atómicos del servidor (`increment(1)` / `increment(-1)`) verificando el estado actual antes de decrementar para evitar valores negativos.
   - `firestore.rules` ahora vincula de forma atómica los cambios de `likesCount` a la creación o eliminación del documento propio en `reactions/{uid}` (`exists`/`existsAfter`), impide hilos de mensajes directos hacia uno mismo (`participants[0] != participants[1]`) y acota el rango de las marcas de tiempo `at` en chats, publicaciones y mensajes.

9. **Cumpleaños obligatorio en directorio interno (`showBirthday == true`)** — **Corregido y desplegado**
   - `firestore.rules` ahora admite `showBirthday is bool` (compatible con todos los perfiles existentes en `true`).
   - En *Red Social → Editar mi perfil*, cada voluntario puede activar o desactivar la visibilidad de su cumpleaños (solo día y mes, sin el año). `syncVolunteerProfile`, el directorio, el calendario y la sincronización automática en `index.html` respetan la elección del usuario sin sobrescribirla.

10. **Pausa progresiva ante intentos fallidos de acceso de personal y sanitización de errores de arranque** — **Corregido**
    - En `entrar()`, tras 5 intentos fallidos consecutivos en la misma sesión se activa una pausa progresiva en memoria (de 30 a 120 segundos) antes de permitir nuevos reintentos, sumada a la limitación del servidor de autenticación.
    - Los manejadores globales de `error` y `unhandledrejection` durante la carga ya no muestran texto técnico interno al usuario.

11. **Posible suplantación de nombre visible en chat/red social y campos editables de `f` en legajos propios** — **Recomendación futura**
    - La identidad real (`senderUid`, `authorUid`) y las marcas `isStaffSender`/`isStaffAuthor` SÍ se verifican en servidor, pero el texto visible (`senderName`, `authorName`) y ciertos subcampos de `f` en voluntarios aprobados (`f.mail`, metadatos de `f.files`) no se comparan contra el documento base para no afectar la edición legítima del correo/documentación propia.

12. **Política de contenido con `'unsafe-inline'`** — **Mejora de mediano plazo**
    - Requerido actualmente por los scripts y eventos inline de `index.html`. Se mitiga mediante escape estricto (`esc()`), validación de URLs/imágenes (`safeImgData()`, `safeUrl()`), integridad SRI en scripts CDN y `object-src 'none'`.

### BAJO

13. **Fuga menor de objeto Blob en función legada `bajaC`** — **Corregido** (`URL.revokeObjectURL` tras la descarga).
14. **Función legada `createStaffMemberByKey` presente en `sapev-firebase.js`** — Sin llamadas desde la UI actual (`addSt()` usa exclusivamente usuario C.U.P. + clave sin guardar la clave ni su hash). Conservar solo mientras existan accesos legados activos.
15. **Validación de elementos en listas (`prefs`, `hab`, `habs`, `fr`)** — `firestore.rules` comprueba el tipo del primer elemento; el cliente ya normaliza la lista completa.
16. **Dependencias de desarrollo** — 3 avisos moderados en `minimatch` dentro de herramientas de lint únicamente.

## Controles Existentes Verificados

- **Reglas de Firestore y Storage:** denegación por defecto; `admins/{uid}`, `staff_uids/{uid}` y `volunteer_access/{uid}` validados en servidor; documentos de menores (`file_faut`, `file_ftdoc`, `file_ftdoc2`) restringidos a C1-ADMIN y al propietario; `audit_logs` inmutable (sin actualización ni borrado); `history` sin actualización; `config/admin_lock` bloqueado a clientes; sin claves de servicio ni credenciales privadas en el frontend.
- **Protección de sesión y datos locales:** persistencia sensible en `localStorage`/`IndexedDB` deshabilitada (`save()` y `fput()` inactivos), cierre de sesión por inactividad de RR. HH. con limpieza de memoria (`STAFF_IDLE_MS`, `clearStaffMemory`) y `localStorage` limitado a marcas de tiempo de lectura.
- **Rendimiento y estabilidad:** todas las suscripciones en tiempo real (`onSnapshot`) tienen límites (`limit(...)` entre 50 y 300; listado RR. HH. paginado de 200 en 200), se limpian al cerrar sesión y los temporizadores se detienen al cambiar de pestaña.

## PoC Verification

Comprobaciones ejecutadas en este entorno tras aplicar y desplegar los cambios:

1. **Suite unitaria de seguridad (`node tests/security-unit.test.mjs`)**: **21/21 pruebas aprobadas**, incluyendo:
   - Bloqueo del borrado masivo en `sapev-firebase.js` y en la interfaz de Administrador C1.
   - Ausencia de la sonda denegada `test/connection`.
   - Generación de nuevos códigos `SAPEV-XXXXXX` con `crypto.getRandomValues`.
   - Validación de protocolo en `qrUrl` tanto en `edit()` como en `firestore.rules`.
   - Prevención de mensajes directos hacia uno mismo y validación de IDs de participantes.
   - Atomicidad de `likesCount` (`exists`/`existsAfter` en `firestore.rules` + `increment(±1)` en `sapev-firebase.js`).
   - Control de privacidad de cumpleaños (`showBirthday is bool`) respetado en reglas, sincronización automática, perfil, directorio y calendario.
   - Pausa progresiva ante intentos fallidos de acceso de personal, acotado de marcas de tiempo `at` y sanitización de errores de arranque.
   - Omisión de `sapev-firebase.js`, respeto de `Cache-Control: no-store` y alineación de versiones (`sapev-i18n.js?v=5`, `sapev-portal.js?v=14`, `sapev-firebase.js?v=38`) en `sw.js` e `index.html`.
2. **Validación sintáctica**: `node --check` sobre `sw.js`, `sapev-firebase.js`, `sapev-portal.js` e `sapev-i18n.js` y compilación `vm.Script` de los **5 scripts inline** en `index.html` sin errores.
3. **Reglas de Firestore (`npx eslint firestore.rules`) y despliegue**: **0 errores / 0 advertencias**, desplegadas exitosamente en el proyecto Firebase mediante `DeployRules`.
4. **Verificación HTTP local (puerto 3000)**:
   - `/` y `/sapev-firebase.js?v=38` responden `HTTP/1.1 200 OK` con `Cache-Control: no-store, no-cache, must-revalidate, private`, `Content-Security-Policy` y `X-Content-Type-Options: nosniff`.
   - `/sapev-portal.js?v=14` y `/sapev-i18n.js?v=5` responden `HTTP/1.1 200 OK` con `Cache-Control: no-cache`, `Content-Security-Policy` y `X-Content-Type-Options: nosniff`.
   - `/sw.js` responde `HTTP/1.1 200 OK` con `Cache-Control: no-cache, no-store, must-revalidate`.
5. **Auditoría de dependencias (`bun audit`)**: 0 vulnerabilidades en `express`; 3 moderadas únicamente en dependencias de desarrollo (`eslint` / `@firebase/eslint-plugin-security-rules`).
6. **Limitación honesta del entorno:** este contenedor no dispone de **Java 11+**, por lo que no se pudo ejecutar el emulador local de Firestore (`tests/firestore.rules.test.mjs`). Tampoco se realizaron pruebas de escritura contra la base de datos de producción para respetar la prohibición absoluta de alterar registros reales.

## Verificación de Entrega para Producción

- [x] Las inscripciones, cuentas, roles y documentos existentes no fueron alterados ni eliminados.
- [x] Se endurecieron y desplegaron reglas de Firestore 100 % aditivas y compatibles con todos los registros históricos existentes.
- [x] Se verificó copia de seguridad local del código con SHA-256 antes de editar.
- [ ] **Pendiente del propietario en Firebase Console:** confirmar el conteo actual de documentos en `applications` y generar una exportación oficial de Firestore como respaldo restaurable.
- [ ] **Pendiente del propietario en Hosting/Consola:** evaluar migrar el sitio estático desde GitHub Pages a Firebase Hosting o Cloudflare Pages para activar todas las cabeceras HTTP de seguridad, y configurar App Check (`recaptchaSiteKey`).
