# CineClub · Catálogo de películas con asistente de IA local

Aplicación web construida con **Vue 3 (Composition API, `<script setup>`) + Vite** para gestionar un catálogo personal de películas y conversar con un asistente experto en cine que se ejecuta localmente mediante **Ollama**.

La interfaz está íntegramente en español. Los datos del catálogo se guardan en el navegador (`localStorage`) y las peticiones a la IA se envían directamente desde el navegador a Ollama, sin backend intermedio.

## Funcionalidades

- **CRUD completo de películas**: agregar, editar y eliminar (con confirmación).
- **Búsqueda por título** (insensible a mayúsculas y tildes) y **filtro por género** (se construye con los géneros presentes en el catálogo).
- **Validación del formulario**: campos obligatorios, año entero entre 1888 y el año actual, calificación entera de 1 a 5 y URL de póster opcional con formato válido (`http://` o `https://`).
- **Resumen del catálogo**: total de películas, cantidad de géneros y nota media.
- **Tarjetas con póster**: imagen opcional con recarga diferida y marcador visual de reserva si no hay póster o la URL falla.
- **Asistente de cine con Ollama**: chat con historial, indicador «Pensando...», manejo de errores y botón «Limpiar chat». El catálogo completo se envía como contexto en cada consulta.
- **Describir con IA**: genera una sinopsis breve en español a partir del título y el año directamente en el formulario.
- **Persistencia local**: el catálogo se guarda automáticamente en `localStorage` (clave `catalogo-peliculas:peliculas`). En la primera visita se cargan cuatro películas de ejemplo.
- **Tema claro y oscuro** automáticos según la preferencia del sistema, con paleta basada en variables CSS.

## Modelo de datos

Cada película tiene la siguiente forma:

| Campo | Tipo | Descripción |
| --- | --- | --- |
| `id` | `string` | Identificador único generado automáticamente. |
| `titulo` | `string` | Título de la película (obligatorio, máx. 120 caracteres). |
| `director` | `string` | Persona que dirige (obligatorio, máx. 100 caracteres). |
| `anio` | `number` | Año de estreno (obligatorio, entero entre 1888 y el año actual). |
| `genero` | `string` | Género libre con sugerencias (obligatorio, máx. 40 caracteres). |
| `calificacion` | `number` | Entero de 1 a 5 (obligatorio). |
| `sinopsis` | `string` | Resumen de la trama (obligatorio, máx. 1000 caracteres). |
| `poster` | `string` | URL opcional de la imagen del póster; cadena vacía si no se indica. |

## Requisitos

- **Node.js** `^20.19.0` o `>=22.12.0` (requisito de Vite 8; se recomienda una versión LTS reciente, por ejemplo Node 22).
- **npm** (incluido con Node.js).
- **Ollama** instalado y disponible en el puerto `11434` (solo necesario para el chat y el botón «Describir con IA»; el catálogo funciona sin Ollama).
- **Modelo de Ollama descargado**. El valor por defecto es `qwen2.5-coder:1.5b`, pero puedes usar cualquier modelo de chat disponible en Ollama cambiando `VITE_OLLAMA_MODEL`.

## Instalación

```bash
# 1. Entra al directorio del proyecto
cd inventario-computacion

# 2. Instala las dependencias
npm install

# 3. (Opcional) Crea tu archivo de variables de entorno
cp .env.example .env
```

El archivo `.env` es opcional: si no existe, la aplicación usa el modelo `qwen2.5-coder:1.5b` y el endpoint de Ollama se elige automáticamente (directo en `localhost` o mediante el proxy de Vite si entras por la IP de la red local).

## Ejecutar Ollama

Si Ollama no está corriendo como servicio del sistema, inícialo en una terminal:

```bash
ollama serve
```

En otra terminal, descarga el modelo (solo la primera vez) y comprueba que está disponible:

```bash
ollama pull qwen2.5-coder:1.5b
ollama list
```

Si cambias de modelo en `.env`, descarga también ese modelo:

```bash
ollama pull <modelo>
```

### Acceso desde otros dispositivos y CORS (`OLLAMA_ORIGINS`)

`vite.config.js` configura Vite para escuchar en todas las interfaces (`host: true`), así que la app es accesible desde la red local, por ejemplo en **http://172.25.4.240:5173** (o desde `http://localhost:5173` en la misma máquina).

- **Si entras por `localhost`**, el navegador llama directamente a `http://localhost:11434/api/chat`. Las versiones recientes de Ollama suelen permitir orígenes `localhost`/`127.0.0.1` por defecto; si el navegador bloquea la petición (error de conexión/CORS en el chat), inicia Ollama indicando el origen:
  ```bash
  OLLAMA_ORIGINS="http://localhost:5173,http://127.0.0.1:5173" ollama serve
  ```
- **Si entras por la IP de la red local** (como `http://172.25.4.240:5173`), la app usa el proxy `/ollama` de Vite, que reenvía a Ollama en `127.0.0.1:11434` desde el propio servidor Vite. Por eso el chat funciona aunque Ollama solo escuche en localhost y sin configurar CORS. Este proxy está activo en `npm run dev` y `npm run preview`; si sirves `dist/` con otro servidor, define `VITE_OLLAMA_URL` apuntando a Ollama.
- Si quieres que un navegador llame **directamente** a Ollama por la IP (sin proxy), tendrías que exponer Ollama con `OLLAMA_HOST=0.0.0.0:11434`, definir `VITE_OLLAMA_URL=http://172.25.4.240:11434/api/chat` en `.env` y añadir el origen a CORS:
  ```bash
  OLLAMA_ORIGINS="http://localhost:5173,http://172.25.4.240:5173" OLLAMA_HOST=0.0.0.0:11434 ollama serve
  ```
  No es necesario con la configuración actual; el proxy evita exponer Ollama a la red.
- Si Vite usa otro puerto, añade ese origen exacto. Si Ollama ya estaba corriendo, detenlo y vuelve a iniciarlo con la variable, o reinicia el servicio de Ollama.
- En macOS con la app de Ollama: `launchctl setenv OLLAMA_ORIGINS "http://localhost:5173,http://127.0.0.1:5173"` y reinicia la aplicación.
- En Linux con el servicio systemd: `sudo systemctl edit ollama` y añade `Environment="OLLAMA_ORIGINS=http://localhost:5173,http://127.0.0.1:5173"`, seguido de `sudo systemctl restart ollama`.
- Evita usar `OLLAMA_ORIGINS="*"` salvo que sea imprescindible; es más seguro permitir solo el origen de tu app.

## Ejecutar la aplicación

Con Ollama en marcha (para la IA), inicia el servidor de desarrollo de Vite:

```bash
npm run dev
```

Abre la URL que muestre Vite. Normalmente verás dos:

- **Local:** `http://localhost:5173` (desde esta misma máquina).
- **Network:** `http://172.25.4.240:5173` (desde esta máquina o desde otro dispositivo de la red local; la IP puede variar según la red).

No hace falta ningún backend adicional. Si la IP de la máquina cambia, Vite mostrará la nueva en la línea «Network»; para consultarla manualmente puedes usar `hostname -I`.

Si Ollama no está iniciado, el catálogo, las búsquedas y el CRUD siguen funcionando; el chat y «Describir con IA» mostrarán un mensaje de error claro indicando cómo iniciar Ollama o descargar el modelo.

## Variables de entorno

Copia `.env.example` a `.env` y ajusta los valores:

| Variable | Valor por defecto | Descripción |
| --- | --- | --- |
| `VITE_OLLAMA_MODEL` | `qwen2.5-coder:1.5b` | Modelo de Ollama usado por el chat y por «Describir con IA». Debe estar descargado (`ollama pull <modelo>`). |
| `VITE_OLLAMA_URL` | Automático (ver nota) | Endpoint de chat de Ollama. Si no se define: en `localhost` usa `http://localhost:11434/api/chat` y desde otros orígenes (como `http://172.25.4.240:5173`) usa el proxy `/ollama/api/chat` de Vite. Defínelo solo si Ollama está en otra dirección/puerto o sirves `dist/` con otro servidor. |

> Las variables con prefijo `VITE_` se exponen en el código del cliente. No guardes secretos en ellas. Tras modificar `.env`, reinicia `npm run dev`.

## Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Inicia Vite en modo desarrollo con recarga en caliente. |
| `npm run build` | Genera la compilación de producción en `dist/`. |
| `npm run preview` | Sirve localmente la compilación de `dist/`. |

## Estructura del proyecto

```text
inventario-computacion/
├── public/
│   └── favicon.svg               # Icono de la aplicación
├── src/
│   ├── components/
│   │   ├── ChatAsistente.vue     # Chat con Ollama: historial, estados y limpieza
│   │   ├── Encabezado.vue        # Cabecera y estadísticas del catálogo
│   │   ├── FormularioPelicula.vue# Alta/edición, validación y "Describir con IA"
│   │   ├── ListaPeliculas.vue    # Grid responsive y estado vacío
│   │   └── TarjetaPelicula.vue   # Tarjeta con póster, nota, sinopsis y acciones
│   ├── composables/
│   │   └── usePeliculas.js       # Modelo, datos de ejemplo, CRUD y localStorage
│   ├── services/
│   │   └── ollama.js             # Cliente de /api/chat, prompt de sistema y sinopsis
│   ├── App.vue                   # Estado principal: búsqueda, filtro, edición y avisos
│   ├── main.js                   # Punto de entrada de Vue
│   └── style.css                 # Variables CSS, tema claro/oscuro y estilos base
├── .env.example                  # Plantilla de variables de entorno
├── .gitignore
├── index.html
├── package.json
├── vite.config.js                # Vite en todas las interfaces + proxy /ollama
├── docs/
│   └── REGISTRO_OPENCODE.md      # Registro de fases, problemas y soluciones
└── README.md
```

> El directorio puede conservar el nombre histórico `inventario-computacion/`; el paquete npm ya se llama `catalogo-peliculas`.

## Integración con Ollama

El servicio `src/services/ollama.js` envía peticiones `POST` a `http://localhost:11434/api/chat` (en `localhost`) o a `/ollama/api/chat` (a través del proxy de Vite cuando se entra por la IP de la red local), con este cuerpo:

```json
{
  "model": "<VITE_OLLAMA_MODEL>",
  "messages": [
    { "role": "system", "content": "..." },
    { "role": "user", "content": "..." }
  ],
  "stream": false
}
```

- **Chat**: el mensaje de sistema usa el prompt «Eres un asistente experto en cine. Recomienda películas basándote en el catálogo del usuario y responde en español» y añade la lista actual de películas del catálogo (título, año, director, género, calificación y sinopsis recortada) junto con reglas para recomendar solo películas del catálogo. El historial de la conversación se envía en cada petición; la bienvenida local no se incluye.
- **Describir con IA**: envía el título y el año a Ollama para redactar una sinopsis breve en español y rellena el campo «Sinopsis» del formulario. El botón se habilita cuando el título y un año válido están completos.
- **Errores y tiempo de espera**: si Ollama no responde, el modelo no está descargado o se supera el tiempo máximo (120 s), se muestra un mensaje claro en la interfaz sin bloquear el resto de la aplicación.

## Cómo se desarrolló

El proyecto se construyó de forma iterativa en seis fases con **OpenCode** como agente de programación en terminal. En esta sesión, OpenCode utilizó el modelo **DeepSeek V4.1 Flash 1214 Free** para leer el repositorio, proponer y aplicar los cambios, ejecutar `npm run build` después de cada fase y probar la aplicación en un navegador real.

La integración de IA de la aplicación se apoyó en **Ollama** como motor local. El modelo utilizado por defecto es **`qwen2.5-coder:1.5b`**, descargado con `ollama pull qwen2.5-coder:1.5b`; OpenCode lo consultó durante el desarrollo para validar el chat y el botón «Describir con IA». El modelo es configurable con `VITE_OLLAMA_MODEL`.

Las fases fueron: (1) migración del inventario a catálogo de películas, (2) integración con Ollama, (3) estilos, (4) revisión y pruebas, (5) README y (6) entrega y evidencia. El detalle de archivos, problemas y soluciones está en [`docs/REGISTRO_OPENCODE.md`](docs/REGISTRO_OPENCODE.md).

> Nota sobre el modelo local: `qwen2.5-coder:1.5b` es un modelo pequeño y ligero; para respuestas más rápidas y precisas en recomendaciones y sinopsis se recomienda usar un modelo de chat más grande (por ejemplo `llama3.2:3b`) configurándolo en `.env`.

## Verificación

```bash
npm run build
```

La compilación debe terminar sin errores y generar los archivos en `dist/`.
