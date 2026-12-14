# TP 14 - Reservas con Autenticación y Sesiones (MongoDB + Express + EJS)

Aplicación web con vistas EJS y API REST para la gestión de reservas de salas de estudio, incorporando **registro de usuarios**, **inicio y cierre de sesión**, **persistencia de sesiones en MongoDB (`connect-mongo`)** y **protección de todas las operaciones de escritura** tanto en la interfaz Web (`303` a `/auth/login`) como en la API (`401` JSON), manteniendo públicas las consultas, búsquedas, filtros, ordenamiento, paginación y lectura de detalle heredados del TP 13.

---

## 1. Instalación y Ejecución

1. Clonar el repositorio e instalar las dependencias exactas desde el lockfile (incorporando `bcryptjs` `3.0.3`, `express-session` `1.18.2` y `connect-mongo` `5.1.0`):
   ```bash
   npm ci
   ```
2. Copiar `.env.example` a `.env` y completar la URI de MongoDB Atlas apuntando a la base `reservas_salas_u14` (colecciones `reservas`, `usuarios` y `sesiones`).
3. Generar un secreto aleatorio estable para `SESSION_SECRET` y guardarlo únicamente en `.env`:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
4. Verificar formato, linting y conexión a la base antes de iniciar:
   ```bash
   npm run check
   node --env-file=.env scripts/comprobar-conexion.js
   ```
5. Iniciar el servidor en modo desarrollo:
   ```bash
   node --env-file=.env src/index.js
   ```

---

## 2. Configuración sin Secretos (`.env.example`)

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<usuario>:<clave>@<cluster>.mongodb.net/reservas_salas_u14
SESSION_SECRET=
```

El archivo `.env` privado, credenciales, hashes y cookies reales están excluidos del repositorio mediante `.gitignore`.

---

## 3. Arquitectura de Autenticación, Sesiones y Protección

### Modelo y Servicio de Usuarios (`src/modelos/Usuario.js` y `src/servicios/usuarios.js`)
- **Modelo `Usuario`:** Define `email` único con índice preparado antes de escuchar solicitudes y `claveHash` con `select: false` para que nunca se incluya en consultas normales ni respuestas públicas.
- **Registro (`registrar`):** Verifica tipos de texto, normaliza únicamente el `email` (`.trim().toLowerCase()`), exige una contraseña de entre **12 caracteres** y **72 bytes** (límite efectivo de `bcrypt` en UTF-8) sin alterarla ni recortar espacios, y almacena su hash generado con `bcryptjs`. Devuelve solo `{ id, email }` (`201 Created`), rechaza datos inválidos con `400` y correos duplicados con `409`. Registrar no inicia sesión automáticamente.
- **Autenticación (`autenticar`):** Busca el usuario por `email`, solicita explícitamente `+claveHash` y verifica la contraseña mediante `bcrypt.compare(clave, usuario.claveHash)`. Ante formato inválido devuelve `400`; ante credenciales incorrectas de formato válido devuelve `401` con mensaje genérico.

### Almacén Persistente y Cookie de Sesión (`src/app.js`)
- **Persistencia en MongoDB:** `express-session` utiliza `MongoStore.create({ client: mongoose.connection.getClient(), collectionName: "sesiones", ttl: 3600 })`, reutilizando la conexión activa de Mongoose sin abrir una segunda conexión ni usar `MemoryStore`.
- **Cookie `reservas.sid`:** Configurada con `httpOnly: true`, `sameSite: "lax"`, `maxAge: 60 * 60 * 1000` (1 hora) y `secure: process.env.NODE_ENV === "production"` (en desarrollo local por HTTP permanece `false`).
- **Ciclo de sesión:** Al ingresar (`login`), se invoca `req.session.regenerate(...)`, se guarda `req.session.usuario = { id, email }` y se espera `req.session.save(...)` antes de responder. Al salir (`salir`), se ejecuta `req.session.destroy(...)` y `res.clearCookie("reservas.sid")`.

### Middlewares de Autorización (`src/middlewares/autenticacion.js`)
- **`exigirSesionWeb`:** Protege los formularios y `POST` de alta, edición, cambio de estado y eliminación en `/reservas`. Si no existe `req.session?.usuario`, responde `303 See Other` hacia `/auth/login` sin ejecutar validaciones ni operaciones de escritura. Asimismo, las vistas EJS ocultan los enlaces de acciones cuando `usuario` es `null`.
- **`exigirSesionApi`:** Protege `POST /api/reservas`, `PUT /api/reservas/:id`, `PATCH /api/reservas/:id` y `DELETE /api/reservas/:id`. Sin sesión activa responde `401 Unauthorized` con `{ "error": "No autenticado." }`.

---

## 4. Contratos de Rutas

### Rutas de Autenticación y Sesión (TP 14)
| Función | Interfaz Web | Interfaz API | Respuestas clave |
| :--- | :--- | :--- | :--- |
| **Registro** | `GET /auth/registro`, `POST /auth/registro` | `POST /api/auth/registro` | `201` (`{ id, email }`) / HTML confirmación; `400` datos inválidos; `409` email duplicado |
| **Login** | `GET /auth/login`, `POST /auth/login` | `POST /api/auth/login` | API `200` + cookie `reservas.sid`; Web `303` a `/reservas`; `401` credenciales inválidas |
| **Estado de sesión** | Email y enlaces en barra de navegación (`res.locals.usuario`) | `GET /api/auth/sesion` | API `200` con `{ usuario: { id, email } }` o `401` sin sesión |
| **Logout** | `POST /auth/salir` | `POST /api/auth/salir` | API `204 No Content` sin cuerpo; Web `303` a `/reservas` |

### Rutas de Reservas (Heredadas y Protegidas)
- **Consultas públicas (sin sesión):** `GET /`, `GET /estado`, `GET /reservas` (búsqueda `q`, filtro `sala`, `orden`, `pagina`, `limite`), `GET /reservas/:id`, `GET /api/reservas`, `GET /api/reservas/consulta` y `GET /api/reservas/:id`.
- **Escrituras protegidas (requieren sesión):**
  - **Web (`exigirSesionWeb`):** `GET/POST /reservas/nueva`, `GET/POST /reservas/:id/editar`, `GET/POST /reservas/:id/estado`, `GET/POST /reservas/:id/eliminar`.
  - **API (`exigirSesionApi`):** `POST /api/reservas`, `PUT /api/reservas/:id`, `PATCH /api/reservas/:id`, `DELETE /api/reservas/:id`.

---

## 5. Matriz de Comprobaciones y Evidencia de Resultados

### Datos de Práctica (`reservas_salas_u14`)
- **Cuentas ficticias de prueba:** `estudiante@example.com` (probada desde Postman) y una segunda cuenta registrada desde el navegador, ambas con contraseña ficticia de al menos 12 caracteres (`Aula-14-clave-demo`).
- **Reservas ficticias iniciales:** Se cargaron dos reservas válidas desde el formulario web autenticado; se conservó una en la colección `reservas` y se utilizó la segunda para comprobar edición, cambio de estado y eliminación con confirmación.

### Matriz de Verificación (Web y API)

1. **Registro nuevo y email duplicado (`POST /api/auth/registro`):**
   - **Esperado:** `201 Created` devolviendo únicamente `{ id, email }` sin `claveHash` en el primer envío; `409 Conflict` al repetir el mismo correo.
   - **Observado:** Respondió `201 Created` con el ID generado y el email normalizado; al repetir la petición respondió `409 Conflict` sin duplicar registros.

2. **Inicio de sesión y lectura de sesión activa (`POST /api/auth/login` y `GET /api/auth/sesion`):**
   - **Esperado:** `200 OK` con emisión de cookie `reservas.sid` (`HttpOnly`) al ingresar; `200 OK` con `{ usuario: { id, email } }` al consultar sesión.
   - **Observado:** Postman recibió la cookie `reservas.sid` y `GET /api/auth/sesion` devolvió solo `id` y `email`, sin exponer `clave` ni `claveHash`.

3. **Consultas públicas sin autenticación (`GET /api/reservas` y `GET /api/reservas/consulta`):**
   - **Esperado:** `200 OK` sin necesidad de enviar cookie de sesión.
   - **Observado:** Ambas rutas devolvieron `200 OK` aplicando criterios de búsqueda, filtro, orden y paginación normalmente.

4. **Bloqueo de escrituras en API sin sesión (`POST`, `PUT`, `PATCH`, `DELETE` en `/api/reservas`):**
   - **Esperado:** `401 Unauthorized` con `{ "error": "No autenticado." }` sin modificar la base de datos.
   - **Observado:** Todas las operaciones de escritura sin cookie devolvieron `401` y al volver a leer los registros se comprobó que permanecían intactos.

5. **Validaciones de negocio con sesión activa (`POST /api/reservas` y `GET /api/reservas/:id`):**
   - **Esperado:** `400 Bad Request` ante datos inválidos y `404 Not Found` ante un ID válido inexistente.
   - **Observado:** Se mantuvieron las respuestas `400` y `404`, confirmando que tener sesión iniciada no saltea las validaciones del negocio.

6. **Cierre de sesión en API (`POST /api/auth/salir` y `GET /api/auth/sesion`):**
   - **Esperado:** `204 No Content` sin cuerpo al salir y `401 Unauthorized` en consultas posteriores.
   - **Observado:** `POST /api/auth/salir` respondió `204` vacío, eliminó la sesión de MongoDB y `GET /api/auth/sesion` pasó a responder `401`.

7. **Registro, ingreso y navegación condicional en Web (`GET/POST /auth/registro` y `/auth/login`):**
   - **Esperado:** Confirmación de alta sin iniciar sesión automática; tras el login, visualización del email activo y de los botones de escritura en las vistas.
   - **Observado:** El navegador mantuvo un estado independiente al de Postman y adaptó la barra de navegación y los botones de acción según la sesión.

8. **Bloqueo de formularios y `POST` web sin sesión (Navegador y Postman `x-www-form-urlencoded`):**
   - **Esperado:** Redirección `303 See Other` hacia `/auth/login` tanto al visitar los formularios (`GET`) como al enviar los `POST` (`/reservas`, `/editar`, `/estado`, `/eliminar`) sin cookie.
   - **Observado:** Desactivando el seguimiento automático de redirecciones en Postman, todas las rutas protegidas devolvieron `303 See Other` con `Location: /auth/login` sin alterar MongoDB.

9. **Ciclo CRUD autenticado cruzado y persistencia tras reinicio de Node:**
   - **Esperado:** Sincronización de cambios entre Web y API, y conservación de una sesión vigente tras reiniciar el servidor con el mismo `SESSION_SECRET`.
   - **Observado:** Se verificó alta, edición, cambio de estado y baja con confirmación en ambas interfaces; al reiniciar Node la sesión siguió activa hasta ejecutar `POST /auth/salir`.

## 6. Explicación de lo Comprobado

1. **¿Qué se guarda en `usuarios` y en `sesiones`?**
   En la colección `usuarios` se almacenan los datos propios de cada cuenta registrada: `_id`, `email` (único y normalizado en minúsculas), `claveHash` (el resultado irreversible generado con `bcryptjs`, nunca la contraseña en texto plano) y las marcas de tiempo (`createdAt`, `updatedAt`). En la colección `sesiones`, gestionada por `connect-mongo` sobre la conexión de Mongoose, se guarda cada sesión activa con su `_id`, la fecha de expiración (`expires`) y el objeto serializado `session` que contiene los metadatos de la cookie y el usuario público (`{ id, email }`).

2. **¿Por qué no comparamos dos hashes nuevos?**
   Porque `bcrypt` genera una *salt* aleatoria distinta cada vez que se ejecuta `bcrypt.hash()`. Si al iniciar sesión volviéramos a hashear la clave ingresada, obtendríamos una cadena completamente distinta a la guardada en `claveHash` aunque la contraseña sea la misma. En cambio, `bcrypt.compare(claveIngresada, claveHash)` extrae la *salt* y el factor de costo embebidos en el hash almacenado y comprueba si ambos corresponden a la misma contraseña.

3. **¿Qué envía la cookie `reservas.sid`?**
   La cookie `reservas.sid` no transporta la contraseña, el correo ni los datos de perfil del usuario: envía únicamente el identificador de sesión firmado criptográficamente con `SESSION_SECRET`. En cada solicitud, `express-session` valida esa firma y recupera el documento asociado desde la colección `sesiones` de MongoDB. Como tiene el atributo `HttpOnly`, el navegador impide leerla desde JavaScript del lado cliente, y navegador y Postman mantienen estados distintos porque cada cliente administra su propio almacén aislado de cookies.

4. **¿Por qué registrar no inicia sesión?**
   Separar el alta de usuario (`POST /auth/registro`) del inicio de sesión (`POST /auth/login`) mantiene responsabilidades claras: registrar valida los datos, crea el documento en `usuarios` y confirma la operación (`201` en API o pantalla de confirmación en Web), mientras que el inicio de sesión es el único flujo encargado de autenticar credenciales, regenerar el identificador de sesión (`req.session.regenerate`) y emitir la cookie autenticada.

5. **¿Qué se invalida al salir?**
   Al enviar `POST /auth/salir` o `POST /api/auth/salir`, el servidor ejecuta `req.session.destroy()`, eliminando el documento de la sesión en la colección `sesiones` de MongoDB, y responde con `res.clearCookie("reservas.sid")` para borrar la cookie en el cliente. La cuenta en `usuarios` permanece guardada para futuros ingresos, pero cualquier solicitud posterior que intente reutilizar esa cookie deja de tener sesión válida.