# CineClub · Catálogo de películas con asistente de IA local

**Repositorio oficial:** [github.com/Airton20/cineclub-catalogo-peliculas](https://github.com/Airton20/cineclub-catalogo-peliculas)

Aplicación web construida con **Vue 3 (Composition API, `<script setup>`) + Vite** con estética de sala de cine en **negro obsidiana y rojo carmesí** para gestionar tu catálogo personal de películas y conversar con un asistente experto en cine ejecutado localmente con **Ollama**.

La interfaz está íntegramente en español. Los datos del catálogo se guardan en el navegador (`localStorage`) y las peticiones a la IA pasan directo a Ollama en `localhost` o por el proxy `/ollama` de Vite cuando entras desde la IP de la red local.

---

## Tecnologías y herramientas usadas

| Tecnología / herramienta | Uso en el proyecto |
| --- | --- |
| **Vue 3.5** (`<script setup>`, Composition API) | Componentes reactivos, estado, computed, watch y transiciones. |
| **Vite 8** + `@vitejs/plugin-vue` | Servidor de desarrollo, recarga en caliente y compilación de producción. |
| **JavaScript ES Modules** | Lógica de componentes, composables y servicios. |
| **CSS3** (variables CSS, grid, flexbox, transiciones) | Tema visual rojo/negro, diseño responsive y animaciones ligeras. |
| **HTML5 Canvas API** + **FileReader / File API** | Subida de póster desde el dispositivo, redimensionado (máx. 600×900) y conversión a WebP/JPEG. |
| **Web Storage (`localStorage`)** | Persistencia del catálogo, películas destacadas y migración de películas de ejemplo. |
| **Fetch API + `AbortController`** | Cliente del chat con Ollama, timeout de 120 s y mensajes de error claros. |
| **Ollama** (`POST /api/chat`) | Asistente de cine con IA local; modelo configurable (por defecto `qwen2.5-coder:1.5b`). |
| **Proxy de Vite** (`/ollama`) | Acceso al chat desde otros dispositivos de la red local sin exponer Ollama ni configurar CORS. |
| **SVG** | Pósters de ejemplo, iconos e interfaz escalable. |
| **Git / GitHub** | Control de versiones y publicación del proyecto. |

---

## Funcionalidades principales

- **Tema cine rojo y negro**: paleta negro obsidiana y rojo carmesí, cabecera tipo marquesina con luces de neón y tarjeta interactiva de **Función destacada**.
- **CRUD completo de películas**: agregar, ver ficha completa, editar y eliminar con **modal de confirmación**.
- **Filtros rápidos y ordenamiento**: búsqueda por título o director (insensible a mayúsculas y tildes), **botones rápidos por género** y orden por más recientes, mejor calificadas o título (A–Z).
- **Modal de ficha completa**: haz clic en cualquier póster (o en la función destacada) para ver la sinopsis completa, calificación y acciones rápidas.
- **Formulario interactivo**:
  - Validación completa (título, director, año entre `1888` y el año actual, género, calificación y sinopsis).
  - **Selector interactivo de estrellas (1–5)** con vista previa y navegación completa con teclado (flechas, `Home` y `End`).
  - Contador de caracteres para la sinopsis (`0 / 1000`).
  - **Subir póster desde tu dispositivo** (JPG, PNG, WebP, GIF o AVIF) con vista previa, opción de cambiarlo o quitarlo y optimización automática de la imagen.
- **Función destacada elegible**: el botón **«Poner en destacada»** abre un selector con tus películas para escoger cuál aparece en el encabezado; la elección se recuerda en `localStorage` y, si se elimina, se elige automáticamente la mejor calificada.
- **Asistente de cine con Ollama (panel lateral)**:
  - Chat con historial, chips de **sugerencias rápidas**, indicador de carga, manejo claro de errores y limpieza de conversación.
  - La insignia indica si Ollama es **local**, **local con proxy de Vite** o **remoto** (según `VITE_OLLAMA_URL`), con tooltip del modelo y endpoint.
  - Responde con exactitud cuántas películas hay y cuáles son, actualizándose al instante al agregar o eliminar películas.
  - Indica la mejor calificada: si hay una o varias con 5 estrellas lo dice y las nombra; si ninguna tiene 5 estrellas, muestra las de mayor calificación (incluidos empates).
  - Si le preguntan qué modelo o versión de IA usa, responde con el modelo configurado (`qwen2.5-coder:1.5b` por defecto).
- **Rendimiento y accesibilidad**: sin peticiones externas (fuentes del sistema), sin efectos pesados de desenfoque/filtros, bloqueo de scroll compartido entre modales y chat, cierre con `Escape`, etiquetas ARIA y soporte de movimiento reducido.
- **Notificaciones flotantes (*toast*)**: confirmaciones discretas al crear, actualizar, eliminar o cambiar la destacada.
- **Persistencia local**: guardado automático en `localStorage` (clave `catalogo-peliculas:peliculas`). La primera visita carga 12 películas de ejemplo y los catálogos existentes reciben una vez las 8 nuevas.

### Películas de ejemplo incluidas

| Título | Año | Género | Calificación |
| --- | --- | --- | --- |
| Matrix | 1999 | Ciencia ficción | 5/5 |
| El laberinto del fauno | 2006 | Fantasía | 5/5 |
| Cinema Paradiso | 1988 | Drama | 5/5 |
| Interestelar | 2014 | Ciencia ficción | 4/5 |
| El padrino | 1972 | Drama | 5/5 |
| Pulp Fiction | 1994 | Thriller | 5/5 |
| El viaje de Chihiro | 2001 | Animación | 5/5 |
| Parásitos | 2019 | Thriller | 5/5 |
| El señor de los anillos: La comunidad del anillo | 2001 | Fantasía | 5/5 |
| Ciudad de Dios | 2002 | Drama | 4/5 |
| Whiplash | 2014 | Drama | 4/5 |
| Coco | 2017 | Animación | 4/5 |

---

## Pasos para inicializar el proyecto

Sigue estos pasos en orden para levantar CineClub en tu máquina o en la red local (`http://172.25.4.240:8080/`).

### Paso 1. Verificar requisitos previos

Asegúrate de tener instalado:

- **Git**
- **Node.js** `>= 20.19.0` o `>= 22.12.0` (recomendado LTS 22+)
- **npm** (incluido con Node.js)
- **Ollama** (opcional; solo necesario para el chat IA)

Comprueba las versiones:

```bash
node -v
npm -v
git --version
```

### Paso 2. Clonar el repositorio

Con **SSH** (recomendado si ya configuraste tu llave en GitHub):

```bash
git clone git@github.com:Airton20/cineclub-catalogo-peliculas.git
cd cineclub-catalogo-peliculas
```

O con **HTTPS**:

```bash
git clone https://github.com/Airton20/cineclub-catalogo-peliculas.git
cd cineclub-catalogo-peliculas
```

### Paso 3. Instalar dependencias

```bash
npm install
```

### Paso 4. Configurar variables de entorno (opcional)

Si quieres cambiar el modelo o la URL de Ollama, crea tu archivo `.env` a partir de la plantilla:

```bash
cp .env.example .env
```

Si omites este paso, la app usa automáticamente:
- Modelo: `qwen2.5-coder:1.5b`
- Endpoint: `http://localhost:11434/api/chat` en `localhost` o `/ollama/api/chat` (proxy de Vite) al entrar por la IP de red local.

### Paso 5. Iniciar Ollama y descargar el modelo (opcional para IA)

En una terminal aparte, si Ollama no está corriendo como servicio:

```bash
ollama serve
```

Descarga el modelo por defecto (solo la primera vez) y verifica que esté listo:

```bash
ollama pull qwen2.5-coder:1.5b
ollama list
```

### Paso 6. Iniciar el servidor de desarrollo en el puerto 8080

Para iniciar Vite accesible en la red local (puerto `8080` configurado en `vite.config.js`):

```bash
npm run dev
```

Para enlazarlo **explícitamente** a la IP `172.25.4.240` y puerto `8080`:

```bash
npx vite --host 172.25.4.240 --port 8080 --strictPort
```

O directamente con Node (útil si `node_modules/.bin/vite` no es un enlace simbólico):

```bash
node node_modules/vite/bin/vite.js --host 172.25.4.240 --port 8080 --strictPort
```

### Paso 7. Abrir la aplicación en el navegador

- **Red local:** `http://172.25.4.240:8080/`
- **Local (cuando usas `npm run dev` con `host: true`):** `http://localhost:8080/`

> Para consultar la IP actual de tu equipo en Linux ejecuta `hostname -I`.

### Paso 8. Compilar para producción (opcional)

```bash
npm run build
npm run preview
```

---

## Solución rápida de problemas

| Problema | Solución |
| --- | --- |
| `ERR_MODULE_NOT_FOUND` en `node_modules/.bin/vite` al ejecutar `npm run dev` | Ejecuta `rm -rf node_modules && npm install`, o arranca directamente con `node node_modules/vite/bin/vite.js --host 172.25.4.240 --port 8080 --strictPort`. |
| Puerto `8080` ocupado (`strictPort: true`) | Cierra el proceso que use el puerto (`ss -tlnp \| grep 8080`) o inicia en otro puerto con `--port 8081`. |
| El chat IA no conecta desde `http://172.25.4.240:8080` | Verifica que Ollama esté corriendo en `127.0.0.1:11434` (`ollama list`). El proxy `/ollama` de Vite solo funciona con `npm run dev` o `npm run preview`. |
| Error de CORS desde `http://localhost:8080` | Inicia Ollama con `OLLAMA_ORIGINS="http://localhost:8080,http://127.0.0.1:8080" ollama serve`. |
| El modelo no existe (`404`) | Descárgalo con `ollama pull qwen2.5-coder:1.5b` (o el modelo definido en `VITE_OLLAMA_MODEL`). |

---

## Acceso desde otros dispositivos y CORS (`OLLAMA_ORIGINS`)

`vite.config.js` configura Vite con `host: true`, `port: 8080` y `strictPort: true`, además del proxy `/ollama` hacia `http://127.0.0.1:11434`.

- **Por `http://172.25.4.240:8080`:** el navegador envía las peticiones a `/ollama/api/chat` y Vite las reenvía a Ollama en `127.0.0.1:11434` sin exponer Ollama a la red y sin requerir CORS.
- **Por `http://localhost:8080`:** el navegador llama directo a `http://localhost:11434/api/chat`.
- **Si sirves `dist/` con otro servidor (Nginx, Apache, etc.):** define `VITE_OLLAMA_URL` en `.env` antes de compilar.

---

## Pósters desde el dispositivo

En el formulario **«Agregar película»** puedes pulsar **«Elegir foto de tu dispositivo»** para subir una imagen desde tu equipo o móvil.

- Formatos admitidos: JPG, PNG, WebP, GIF y AVIF (máximo 10 MB).
- La imagen se redimensiona (máx. 600×900) y se convierte a WebP/JPEG para guardarse optimizada en `localStorage`.
- Cada navegador mantiene su propio catálogo y sus propias fotos.
- Las películas de ejemplo siguen usando los pósters SVG de `public/posters/`.

---

## Variables de entorno

| Variable | Valor por defecto | Descripción |
| --- | --- | --- |
| `VITE_OLLAMA_MODEL` | `qwen2.5-coder:1.5b` | Modelo de Ollama para el asistente. |
| `VITE_OLLAMA_URL` | Automático | URL del endpoint `/api/chat` de Ollama. Defínela solo si usas otro host/puerto o sirves `dist/` sin el proxy de Vite. |

> Las variables `VITE_` son públicas en el cliente; no guardes credenciales ni secretos en ellas. Reinicia Vite tras editar `.env`.

---

## Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Inicia Vite en modo desarrollo en el puerto `8080` con recarga en caliente. |
| `npm run build` | Compila la versión de producción en `dist/`. |
| `npm run preview` | Sirve localmente la compilación de `dist/` en el puerto `8080`. |

---

## Estructura del proyecto

```text
cineclub-catalogo-peliculas/
├── public/
│   ├── posters/                  # 12 pósters SVG de ejemplo
│   │   ├── cinema-paradiso.svg
│   │   ├── ciudad-de-dios.svg
│   │   ├── coco.svg
│   │   ├── el-laberinto-del-fauno.svg
│   │   ├── el-padrino.svg
│   │   ├── el-senor-de-los-anillos.svg
│   │   ├── el-viaje-de-chihiro.svg
│   │   ├── interestelar.svg
│   │   ├── matrix.svg
│   │   ├── parasitos.svg
│   │   ├── pulp-fiction.svg
│   │   └── whiplash.svg
│   └── favicon.svg               # Icono de la aplicación
├── src/
│   ├── components/
│   │   ├── ChatAsistente.vue     # Panel lateral IA con Ollama y sugerencias rápidas
│   │   ├── Encabezado.vue        # Hero marquesina, KPIs y función destacada
│   │   ├── FormularioPelicula.vue# Formulario modal, estrellas interactivas y subida de póster
│   │   ├── ListaPeliculas.vue    # Grid responsive y estado vacío con acciones
│   │   └── TarjetaPelicula.vue   # Tarjeta estilo póster de cine
│   ├── composables/
│   │   ├── useBloqueoScroll.js    # Bloqueo compartido de scroll (modales y chat)
│   │   └── usePeliculas.js       # Modelo, películas de ejemplo, CRUD y localStorage
│   ├── services/
│   │   └── ollama.js             # Cliente de /api/chat (directo o vía proxy /ollama)
│   ├── App.vue                   # Estado principal, filtros, modales y toasts
│   ├── main.js                   # Punto de entrada de Vue
│   └── style.css                 # Variables CSS y tema negro obsidiana / rojo carmesí
├── docs/
│   └── REGISTRO_OPENCODE.md      # Registro de fases, problemas y soluciones
├── .env.example                  # Plantilla de variables de entorno
├── .gitignore
├── index.html
├── package.json
├── vite.config.js                # Puerto 8080, host: true y proxy /ollama
└── README.md
```

---

## Modelo de datos

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `id` | `string` | Identificador único generado automáticamente. |
| `titulo` | `string` | Título (obligatorio, máx. 120 caracteres). |
| `director` | `string` | Director/a (obligatorio, máx. 100 caracteres). |
| `anio` | `number` | Año entero entre `1888` y el año actual (obligatorio). |
| `genero` | `string` | Género libre con sugerencias (obligatorio, máx. 40 caracteres). |
| `calificacion` | `number` | Entero de `1` a `5` (obligatorio). |
| `sinopsis` | `string` | Resumen de la trama (obligatorio, máx. 1000 caracteres). |
| `poster` | `string` | Imagen en `data:` URL (subida desde el dispositivo) o ruta web de ejemplo (`/posters/matrix.svg`), o cadena vacía. |

---

## Cómo contribuir / subir cambios con SSH

Repositorio: [https://github.com/Airton20/cineclub-catalogo-peliculas](https://github.com/Airton20/cineclub-catalogo-peliculas)

Si configuras una llave SSH para GitHub (`~/.ssh/id_ed25519`), cambia el remoto a SSH y publica tus cambios:

```bash
git remote set-url origin git@github.com:Airton20/cineclub-catalogo-peliculas.git
git status
git add .
git commit -m "feat: describir cambio"
git push origin main
```

---

## Referencia de desarrollo

El registro de fases, decisiones y evidencia de pruebas iniciales se encuentra en [`docs/REGISTRO_OPENCODE.md`](docs/REGISTRO_OPENCODE.md).
