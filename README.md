# TP 13 - Buscar y Consultar Reservas desde la Web y la API (MongoDB + Express + EJS)

Aplicación web con vistas EJS y API REST para la gestión de reservas de salas de estudio, incorporando **búsqueda por fragmento literal del estudiante (`q`)**, **filtro exacto por sala (`sala`)**, **ordenamiento controlado (`orden`)** y **paginación (`pagina` y `limite`)** compartidos entre `GET /reservas` y `GET /api/reservas/consulta`, conservando intactos el CRUD completo y los contratos previos.

---

## 1. Instalación y Ejecución

1. Clonar el repositorio e instalar las dependencias exactas desde el lockfile:
   ```bash
   npm ci
   ```
2. Copiar `.env.example` a `.env` y configurar la URI de MongoDB Atlas apuntando a la base `reservas_salas_u13` (colección `reservas`).
3. Verificar formato, linting y conexión a la base antes de iniciar:
   ```bash
   npm run check
   node --env-file=.env scripts/comprobar-conexion.js
   ```
4. Iniciar el servidor:
   ```bash
   node --env-file=.env src/index.js
   ```

---

## 2. Configuración sin Secretos (`.env.example`)

```env
PORT=3000
MONGODB_URI=mongodb+srv://<usuario>:<password>@<cluster>.mongodb.net/reservas_salas_u13?retryWrites=true&w=majority
```

El archivo `.env` privado está excluido del repositorio mediante `.gitignore`.

---

## 3. Criterios Permitidos y Búsqueda frente a Filtro

### Criterios de Consulta (`src/servicios/criterios-reservas.js`)
Ambas entradas (`GET /reservas` y `GET /api/reservas/consulta`) validan `req.query` con la misma función `leerCriterios` antes de consultar MongoDB, rechazando con **`400`** parámetros repetidos, valores no textuales, claves desconocidas u operadores de MongoDB en la URL:

* **`q`:** Fragmento literal del nombre del estudiante; aplica `.trim()`, vacío significa todos, máximo **60 caracteres**, insensible a mayúsculas/minúsculas (`i`), sensible a tildes. Todos los metacaracteres de expresión regular (`+`, `[`, `.*`, `(`, `)`, etc.) se escapan antes de construir `RegExp` para que se evalúen estrictamente como texto literal.
* **`sala`:** Igualdad exacta después de `.trim()`, vacío significa todas las salas, máximo **80 caracteres**.
* **`orden`:** Valores admitidos: `"estudiante"` (predeterminado), `"personas-asc"` o `"personas-desc"`, siempre con desempate determinista por `_id: 1`. Un valor vacío (`orden=`) o fuera de catálogo se rechaza con **`400`**.
* **`pagina`:** Entero entre **1** y **1000**; predeterminado **`1`**.
* **`limite`:** Entero entre **1** y **20**; predeterminado **`2`**.

### Diferencia entre Búsqueda y Filtro (y Evolución del Paso 1 al Paso 2)
* **Búsqueda (`q`):** Evalúa coincidencia parcial insensible a mayúsculas sobre `estudiante` mediante una expresión regular escapada (`new RegExp(escaparRegexLiteral(q), "i")`), permitiendo localizar subcadenas o signos literales como `A+B` sin riesgo de inyección de patrones regex.
* **Filtro (`sala`):** Evalúa igualdad exacta sobre el campo `sala` (`filtro.sala = criterios.sala`), combinándose por intersección (`AND`) junto con `q` en el mismo objeto de consulta en el servidor.
* **Evolución de la respuesta de consulta:** En el paso inicial de búsqueda y orden sin páginas, `buscar` devolvía un arreglo directo; al incorporar `pagina` y `limite`, el servicio realiza el conteo con el mismo filtro (`countDocuments`), ordena, aplica salto y límite, calcula `paginas = Math.ceil(total / limite)` y devuelve el objeto `{ datos, pagina, limite, total, paginas }`.

---

## 4. Contratos de Rutas

### Rutas de Consulta (TP 13)
* **`GET /api/reservas/consulta`** (registrada antes de `GET /api/reservas/:id`):
  * **`200 OK` (JSON):** Devuelve `{ datos, pagina, limite, total, paginas }`, incluso cuando `total === 0` (`datos: []`, `paginas: 0`) o cuando `pagina > paginas` (`datos: []` conservando `total` y `paginas` reales).
  * **`400 Bad Request` (JSON):** `{ "error": "..." }` ante criterios inválidos, repetidos o desconocidos.
* **`GET /reservas`**:
  * **`200 OK` (HTML):** Renderiza el formulario `GET` (`q`, `sala`, `orden`, `limite`, botón **Buscar** y enlace **Limpiar**), conserva los criterios activos, construye enlaces **Anterior** / **Siguiente** mediante `URLSearchParams` (sin enviar `pagina` desde el formulario para reiniciar siempre en `1`), informa *"No hay coincidencias"* cuando `total === 0` y muestra *"Página fuera de resultados"* con enlace a la primera página cuando `total > 0` y `datos` está vacío.
  * **`400 Bad Request` (HTML):** Renderiza la vista de error con mensaje seguro y enlace al listado.

### Rutas Heredadas (TP 10, TP 11 y TP 12)
* **Web:** `GET /`, `GET/POST /reservas/nueva`, `GET /reservas/:id`, `GET/POST /reservas/:id/editar` (`303` al detalle), `GET/POST /reservas/:id/estado` (`303` al detalle), `GET/POST /reservas/:id/eliminar` (`303` al listado).
* **API y estado:** `GET /estado`, `GET/POST /api/reservas`, `GET/PUT/PATCH/DELETE /api/reservas/:id`.

---

## 5. Pruebas Reproducibles y Evidencia de Resultados

### Datos de Práctica (`reservas_salas_u13`, colección `reservas`)
Todas registradas con fecha `2026-11-18`, turno `Mañana` y estado inicial `pendiente`:
1. **Ana Alba** (`ana.alba@example.com` | `Sala Norte` | `1` persona) — ID: `6b08424237bf434812612297`
2. **Ana Berta** (`ana.berta@example.com` | `Sala Norte` | `2` personas) — ID: `6b08426b37bf434812612298`
3. **Ana Clara** (`ana.clara@example.com` | `Sala Norte` | `3` personas) — ID: `6b08428d37bf434812612299`
4. **Ana Diana** (`ana.diana@example.com` | `Sala Sur` | `4` personas) — ID: `6b0842b237bf43481261229a`
5. **Bruno Ejemplo** (`bruno@example.com` | `Sala Norte` | `2` personas) — ID: `6b08432237bf43481261229b`
6. **Carla (A+B)** (`carla@example.com` | `Sala Sur` | `1` persona) — ID: `6b08435637bf43481261229c`

### Resultados Verificados (Navegador y Postman)
1. **Consulta base sin parámetros (`GET /api/reservas/consulta` y `GET /reservas`):**
   * Responde `200` con `pagina: 1`, `limite: 2`, `total: 6`, `paginas: 3` y las 2 primeras fichas ordenadas alfabéticamente (`Ana Alba` y `Ana Berta`).
2. **Búsqueda + filtro combinado (`q=ana` y `sala=Sala Norte`):**
   * Con `q=ana` devuelve `total: 4` (las cuatro reservas de Ana). Al agregar `sala=Sala Norte`, filtra exactamente a `total: 3` (`Ana Alba`, `Ana Berta`, `Ana Clara`).
3. **Ordenamiento y paginación comparada entre Web y API:**
   * `GET /api/reservas/consulta?q=ana&sala=Sala%20Norte&orden=personas-asc&pagina=1&limite=2` devuelve `Ana Alba` (`6b08424237bf434812612297`, 1 persona) y `Ana Berta` (`6b08426b37bf434812612298`, 2 personas) con `total: 3`, `paginas: 2`.
   * Al avanzar a `pagina=2` (tanto por API como mediante el enlace **Siguiente** en `/reservas?q=ana&sala=Sala+Norte&orden=personas-asc&pagina=2`), ambas vistas muestran `Ana Clara` (`6b08428d37bf434812612299`, 3 personas), conservan los criterios activos y mantienen `total: 3`.
4. **Reinicio de página y limpieza en el navegador:**
   * Estando en la página 2, modificar un criterio y enviar el formulario reinicia a `pagina=1`. Hacer clic en **Limpiar** vuelve a `/reservas` sin filtros y con `limite=2`.
5. **Búsqueda literal con metacaracteres (`q=A+B`, `q=[`, `q=.*`):**
   * `GET /api/reservas/consulta?q=A%2BB` devuelve `200` con `total: 1` (`Carla (A+B)`, ID `6b08435637bf43481261229c`).
   * `GET /api/reservas/consulta?q=%5B` y `?q=.*` devuelven `200` con `total: 0`, `paginas: 0`, `datos: []`, sin errores de expresión regular ni coincidencias generales.
6. **Sin coincidencias (`q=ZZZsincoincidencias` y `sala=Inexistente`):**
   * Responden `200` con `total: 0`, `paginas: 0`, `datos: []`; la vista web muestra *"No hay coincidencias"* junto con los criterios ingresados y el enlace para limpiar.
7. **Página válida fuera de rango (`q=ana`, `sala=Sala Norte`, `pagina=3`, `limite=2`):**
   * Responde `200` con `datos: []`, `pagina: 3`, `limite: 2`, `total: 3`, `paginas: 2`; la vista web informa página fuera de resultados y ofrece enlace directo a la página 1 conservando `q` y `sala`.
8. **Validación de errores (`400`) y vacíos válidos:**
   * `pagina=0`, `pagina=1.5`, `limite=21`, `orden=inventado`, `orden=` vacío, `q` duplicado o parámetros desconocidos devuelven **`400 JSON`** en API y **`400 HTML`** en web. Con `q=` y `sala=` vacíos se omiten ambas restricciones y se recuperan los 6 registros.
9. **Continuidad del CRUD y reinicio del servidor:**
   * Se verificaron `GET /api/reservas` y `GET /api/reservas/6b08424237bf434812612297`, además del ciclo completo (alta, edición completa de 7 campos, cambio parcial de estado y eliminación) sobre un 7.º registro temporal de prueba, dejando intactos los 6 registros base tras reiniciar el servidor.