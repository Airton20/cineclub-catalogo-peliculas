# CineClub Â· CatÃ¡logo de pelÃ­culas con asistente de IA local

AplicaciÃ³n web construida con **Vue 3 (Composition API, `<script setup>`) + Vite** para gestionar un catÃ¡logo personal de pelÃ­culas y conversar con un asistente experto en cine que se ejecuta localmente mediante **Ollama**.

La interfaz estÃ¡ Ã­ntegramente en espaÃ±ol. Los datos del catÃ¡logo se guardan en el navegador (`localStorage`) y las peticiones a la IA se envÃ­an directamente desde el navegador a Ollama, sin backend intermedio.

## Funcionalidades

- **CRUD completo de pelÃ­culas**: agregar, editar y eliminar (con confirmaciÃ³n).
- **BÃºsqueda por tÃ­tulo** (insensible a mayÃºsculas y tildes) y **filtro por gÃ©nero** (se construye con los gÃ©neros presentes en el catÃ¡logo).
- **ValidaciÃ³n del formulario**: campos obligatorios, aÃ±o entero entre 1888 y el aÃ±o actual, calificaciÃ³n entera de 1 a 5 y pÃ³ster opcional elegido de la galerÃ­a de imÃ¡genes fijas de `public/posters/`.
- **Resumen del catÃ¡logo**: total de pelÃ­culas, cantidad de gÃ©neros y nota media.
- **Tarjetas con pÃ³ster**: imagen opcional con recarga diferida y marcador visual de reserva si no hay pÃ³ster o la imagen falla.
- **Asistente de cine con Ollama**: chat con historial, indicador Â«Pensando...Â», manejo de errores y botÃ³n Â«Limpiar chatÂ». El catÃ¡logo completo se envÃ­a como contexto en cada consulta.
- **Describir con IA**: genera una sinopsis breve en espaÃ±ol a partir del tÃ­tulo y el aÃ±o directamente en el formulario.
- **Persistencia local**: el catÃ¡logo se guarda automÃ¡ticamente en `localStorage` (clave `catalogo-peliculas:peliculas`). En la primera visita se cargan cuatro pelÃ­culas de ejemplo.
- **Tema claro y oscuro** automÃ¡ticos segÃºn la preferencia del sistema, con paleta basada en variables CSS.

## Modelo de datos

Cada pelÃ­cula tiene la siguiente forma:

| Campo | Tipo | DescripciÃ³n |
| --- | --- | --- |
| `id` | `string` | Identificador Ãºnico generado automÃ¡ticamente. |
| `titulo` | `string` | TÃ­tulo de la pelÃ­cula (obligatorio, mÃ¡x. 120 caracteres). |
| `director` | `string` | Persona que dirige (obligatorio, mÃ¡x. 100 caracteres). |
| `anio` | `number` | AÃ±o de estreno (obligatorio, entero entre 1888 y el aÃ±o actual). |
| `genero` | `string` | GÃ©nero libre con sugerencias (obligatorio, mÃ¡x. 40 caracteres). |
| `calificacion` | `number` | Entero de 1 a 5 (obligatorio). |
| `sinopsis` | `string` | Resumen de la trama (obligatorio, mÃ¡x. 1000 caracteres). |
| `poster` | `string` | Ruta web de la imagen del pÃ³ster (por ejemplo `/posters/matrix.svg`); cadena vacÃ­a si no se indica. |

## Requisitos

- **Node.js** `^20.19.0` o `>=22.12.0` (requisito de Vite 8; se recomienda una versiÃ³n LTS reciente, por ejemplo Node 22).
- **npm** (incluido con Node.js).
- **Ollama** instalado y disponible en el puerto `11434` (solo necesario para el chat y el botÃ³n Â«Describir con IAÂ»; el catÃ¡logo funciona sin Ollama).
- **Modelo de Ollama descargado**. El valor por defecto es `qwen2.5-coder:1.5b`, pero puedes usar cualquier modelo de chat disponible en Ollama cambiando `VITE_OLLAMA_MODEL`.

## InstalaciÃ³n

```bash
# 1. Entra al directorio del proyecto
cd Proyecto_Pelicula1

# 2. Instala las dependencias
npm install

# 3. (Opcional) Crea tu archivo de variables de entorno
cp .env.example .env
```

El archivo `.env` es opcional: si no existe, la aplicaciÃ³n usa el modelo `qwen2.5-coder:1.5b` y el endpoint de Ollama se elige automÃ¡ticamente (directo en `localhost` o mediante el proxy de Vite si entras por la IP de la red local).

## Ejecutar Ollama

Si Ollama no estÃ¡ corriendo como servicio del sistema, inÃ­cialo en una terminal:

```bash
ollama serve
```

En otra terminal, descarga el modelo (solo la primera vez) y comprueba que estÃ¡ disponible:

```bash
ollama pull qwen2.5-coder:1.5b
ollama list
```

Si cambias de modelo en `.env`, descarga tambiÃ©n ese modelo:

```bash
ollama pull <modelo>
```

### Acceso desde otros dispositivos y CORS (`OLLAMA_ORIGINS`)

`vite.config.js` configura Vite para escuchar en todas las interfaces (`host: true`), asÃ­ que la app es accesible desde la red local, por ejemplo en **http://172.25.4.240:8080** (o desde `http://localhost:8080` en la misma mÃ¡quina).

- **Si entras por `localhost`**, el navegador llama directamente a `http://localhost:11434/api/chat`. Las versiones recientes de Ollama suelen permitir orÃ­genes `localhost`/`127.0.0.1` por defecto; si el navegador bloquea la peticiÃ³n (error de conexiÃ³n/CORS en el chat), inicia Ollama indicando el origen:
  ```bash
  OLLAMA_ORIGINS="http://localhost:8080,http://127.0.0.1:8080" ollama serve
  ```
- **Si entras por la IP de la red local** (como `http://172.25.4.240:8080`), la app usa el proxy `/ollama` de Vite, que reenvÃ­a a Ollama en `127.0.0.1:11434` desde el propio servidor Vite. Por eso el chat funciona aunque Ollama solo escuche en localhost y sin configurar CORS. Este proxy estÃ¡ activo en `npm run dev` y `npm run preview`; si sirves `dist/` con otro servidor, define `VITE_OLLAMA_URL` apuntando a Ollama.
- Si quieres que un navegador llame **directamente** a Ollama por la IP (sin proxy), tendrÃ­as que exponer Ollama con `OLLAMA_HOST=0.0.0.0:11434`, definir `VITE_OLLAMA_URL=http://172.25.4.240:11434/api/chat` en `.env` y aÃ±adir el origen a CORS:
  ```bash
  OLLAMA_ORIGINS="http://localhost:8080,http://172.25.4.240:8080" OLLAMA_HOST=0.0.0.0:11434 ollama serve
  ```
  No es necesario con la configuraciÃ³n actual; el proxy evita exponer Ollama a la red.
- Si Vite usa otro puerto, aÃ±ade ese origen exacto. Si Ollama ya estaba corriendo, detenlo y vuelve a iniciarlo con la variable, o reinicia el servicio de Ollama.
- En macOS con la app de Ollama: `launchctl setenv OLLAMA_ORIGINS "http://localhost:8080,http://127.0.0.1:8080"` y reinicia la aplicaciÃ³n.
- En Linux con el servicio systemd: `sudo systemctl edit ollama` y aÃ±ade `Environment="OLLAMA_ORIGINS=http://localhost:8080,http://127.0.0.1:8080"`, seguido de `sudo systemctl restart ollama`.
- Evita usar `OLLAMA_ORIGINS="*"` salvo que sea imprescindible; es mÃ¡s seguro permitir solo el origen de tu app.

## Ejecutar la aplicaciÃ³n

Con Ollama en marcha (para la IA), inicia el servidor de desarrollo de Vite:

```bash
npm run dev
```

Abre la URL que muestre Vite. Normalmente verÃ¡s dos:

- **Local:** `http://localhost:8080` (desde esta misma mÃ¡quina).
- **Network:** `http://172.25.4.240:8080` (desde esta mÃ¡quina o desde otro dispositivo de la red local; la IP puede variar segÃºn la red).

No hace falta ningÃºn backend adicional. Si la IP de la mÃ¡quina cambia, Vite mostrarÃ¡ la nueva en la lÃ­nea Â«NetworkÂ»; para consultarla manualmente puedes usar `hostname -I`.

Si Ollama no estÃ¡ iniciado, el catÃ¡logo, las bÃºsquedas y el CRUD siguen funcionando; el chat y Â«Describir con IAÂ» mostrarÃ¡n un mensaje de error claro indicando cÃ³mo iniciar Ollama o descargar el modelo.

## PÃ³sters compartidos en la red local

Los pÃ³sters son imÃ¡genes fijas guardadas en `public/posters/`. Vite sirve esa carpeta directamente como rutas web (`/posters/matrix.svg`), asÃ­ que cualquier persona que abra la app desde otro dispositivo de la red (por ejemplo `http://172.25.4.240:8080`) ve las mismas imÃ¡genes sin base de datos.

- Para agregar un pÃ³ster nuevo, copia la imagen (JPG, PNG, WebP, GIF, AVIF o SVG) dentro de `public/posters/`. AparecerÃ¡ automÃ¡ticamente en la galerÃ­a del formulario Â«Agregar pelÃ­culaÂ».
- En el formulario se elige una de esas imÃ¡genes y el catÃ¡logo guarda su ruta web (`/posters/archivo.jpg`).
- La lista de pelÃ­culas aÃ±adidas se guarda en el `localStorage` de cada navegador: las imÃ¡genes sÃ­ son compartidas por la red, pero cada dispositivo mantiene su propio catÃ¡logo.

## Variables de entorno

Copia `.env.example` a `.env` y ajusta los valores:

| Variable | Valor por defecto | DescripciÃ³n |
| --- | --- | --- |
| `VITE_OLLAMA_MODEL` | `qwen2.5-coder:1.5b` | Modelo de Ollama usado por el chat y por Â«Describir con IAÂ». Debe estar descargado (`ollama pull <modelo>`). |
| `VITE_OLLAMA_URL` | AutomÃ¡tico (ver nota) | Endpoint de chat de Ollama. Si no se define: en `localhost` usa `http://localhost:11434/api/chat` y desde otros orÃ­genes (como `http://172.25.4.240:8080`) usa el proxy `/ollama/api/chat` de Vite. DefÃ­nelo solo si Ollama estÃ¡ en otra direcciÃ³n/puerto o sirves `dist/` con otro servidor. |

> Las variables con prefijo `VITE_` se exponen en el cÃ³digo del cliente. No guardes secretos en ellas. Tras modificar `.env`, reinicia `npm run dev`.

## Scripts disponibles

| Comando | DescripciÃ³n |
| --- | --- |
| `npm run dev` | Inicia Vite en modo desarrollo con recarga en caliente. |
| `npm run build` | Genera la compilaciÃ³n de producciÃ³n en `dist/`. |
| `npm run preview` | Sirve localmente la compilaciÃ³n de `dist/`. |

## Estructura del proyecto

```text
inventario-computacion/
â”œâ”€â”€ public/
â”‚   â””â”€â”€ favicon.svg               # Icono de la aplicaciÃ³n
â”œâ”€â”€ src/
â”‚   â”œâ”€â”€ components/
â”‚   â”‚   â”œâ”€â”€ ChatAsistente.vue     # Chat con Ollama: historial, estados y limpieza
â”‚   â”‚   â”œâ”€â”€ Encabezado.vue        # Cabecera y estadÃ­sticas del catÃ¡logo
â”‚   â”‚   â”œâ”€â”€ FormularioPelicula.vue# Alta/ediciÃ³n, validaciÃ³n y "Describir con IA"
â”‚   â”‚   â”œâ”€â”€ ListaPeliculas.vue    # Grid responsive y estado vacÃ­o
â”‚   â”‚   â””â”€â”€ TarjetaPelicula.vue   # Tarjeta con pÃ³ster, nota, sinopsis y acciones
â”‚   â”œâ”€â”€ composables/
â”‚   â”‚   â””â”€â”€ usePeliculas.js       # Modelo, datos de ejemplo, CRUD y localStorage
â”‚   â”œâ”€â”€ services/
â”‚   â”‚   â””â”€â”€ ollama.js             # Cliente de /api/chat, prompt de sistema y sinopsis
â”‚   â”œâ”€â”€ App.vue                   # Estado principal: bÃºsqueda, filtro, ediciÃ³n y avisos
â”‚   â”œâ”€â”€ main.js                   # Punto de entrada de Vue
â”‚   â””â”€â”€ style.css                 # Variables CSS, tema claro/oscuro y estilos base
â”œâ”€â”€ .env.example                  # Plantilla de variables de entorno
â”œâ”€â”€ .gitignore
â”œâ”€â”€ index.html
â”œâ”€â”€ package.json
â”œâ”€â”€ vite.config.js                # Vite en todas las interfaces + proxy /ollama
â”œâ”€â”€ docs/
â”‚   â””â”€â”€ REGISTRO_OPENCODE.md      # Registro de fases, problemas y soluciones
â””â”€â”€ README.md
```

> El directorio puede conservar el nombre histÃ³rico `inventario-computacion/`; el paquete npm ya se llama `catalogo-peliculas`.

## IntegraciÃ³n con Ollama

El servicio `src/services/ollama.js` envÃ­a peticiones `POST` a `http://localhost:11434/api/chat` (en `localhost`) o a `/ollama/api/chat` (a travÃ©s del proxy de Vite cuando se entra por la IP de la red local), con este cuerpo:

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

- **Chat**: el mensaje de sistema usa el prompt Â«Eres un asistente experto en cine. Recomienda pelÃ­culas basÃ¡ndote en el catÃ¡logo del usuario y responde en espaÃ±olÂ» y aÃ±ade la lista actual de pelÃ­culas del catÃ¡logo (tÃ­tulo, aÃ±o, director, gÃ©nero, calificaciÃ³n y sinopsis recortada) junto con reglas para recomendar solo pelÃ­culas del catÃ¡logo. El historial de la conversaciÃ³n se envÃ­a en cada peticiÃ³n; la bienvenida local no se incluye.
- **Describir con IA**: envÃ­a el tÃ­tulo y el aÃ±o a Ollama para redactar una sinopsis breve en espaÃ±ol y rellena el campo Â«SinopsisÂ» del formulario. El botÃ³n se habilita cuando el tÃ­tulo y un aÃ±o vÃ¡lido estÃ¡n completos.
- **Errores y tiempo de espera**: si Ollama no responde, el modelo no estÃ¡ descargado o se supera el tiempo mÃ¡ximo (120 s), se muestra un mensaje claro en la interfaz sin bloquear el resto de la aplicaciÃ³n.

## CÃ³mo se desarrollÃ³

El proyecto se construyÃ³ de forma iterativa en seis fases con **OpenCode** como agente de programaciÃ³n en terminal. En esta sesiÃ³n, OpenCode utilizÃ³ el modelo **DeepSeek V4.1 Flash 1214 Free** para leer el repositorio, proponer y aplicar los cambios, ejecutar `npm run build` despuÃ©s de cada fase y probar la aplicaciÃ³n en un navegador real.

La integraciÃ³n de IA de la aplicaciÃ³n se apoyÃ³ en **Ollama** como motor local. El modelo utilizado por defecto es **`qwen2.5-coder:1.5b`**, descargado con `ollama pull qwen2.5-coder:1.5b`; OpenCode lo consultÃ³ durante el desarrollo para validar el chat y el botÃ³n Â«Describir con IAÂ». El modelo es configurable con `VITE_OLLAMA_MODEL`.

Las fases fueron: (1) migraciÃ³n del inventario a catÃ¡logo de pelÃ­culas, (2) integraciÃ³n con Ollama, (3) estilos, (4) revisiÃ³n y pruebas, (5) README y (6) entrega y evidencia. El detalle de archivos, problemas y soluciones estÃ¡ en [`docs/REGISTRO_OPENCODE.md`](docs/REGISTRO_OPENCODE.md).

> Nota sobre el modelo local: `qwen2.5-coder:1.5b` es un modelo pequeÃ±o y ligero; para respuestas mÃ¡s rÃ¡pidas y precisas en recomendaciones y sinopsis se recomienda usar un modelo de chat mÃ¡s grande (por ejemplo `llama3.2:3b`) configurÃ¡ndolo en `.env`.

## VerificaciÃ³n

```bash
npm run build
```

La compilaciÃ³n debe terminar sin errores y generar los archivos en `dist/`.
