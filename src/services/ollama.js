const OLLAMA_URL_CONFIGURADA = import.meta.env.VITE_OLLAMA_URL?.trim()

function esOrigenLocal() {
  if (typeof window === 'undefined' || !window.location?.hostname) return true
  return ['localhost', '127.0.0.1', '::1', '[::1]'].includes(window.location.hostname)
}

// En localhost se llama directo a Ollama; desde otros orígenes (p. ej. la IP de
// la red local) se usa el proxy /ollama de Vite (vite.config.js), que reenvía a
// Ollama en 127.0.0.1. Así no hace falta exponer Ollama ni configurar CORS.
const USA_PROXY = !OLLAMA_URL_CONFIGURADA && !esOrigenLocal()
const OLLAMA_CHAT_URL =
  OLLAMA_URL_CONFIGURADA ||
  (esOrigenLocal() ? 'http://localhost:11434/api/chat' : '/ollama/api/chat')
const OLLAMA_MODEL = import.meta.env.VITE_OLLAMA_MODEL?.trim() || 'qwen2.5-coder:1.5b'
const TIEMPO_MAXIMO_MS = 120_000

const SYSTEM_PROMPT =
  'Eres un asistente experto en cine. Recomienda películas basándote en el catálogo del usuario y responde en español'

const SYSTEM_PROMPT_SINOPSIS =
  'Eres un asistente experto en cine y redactas sinopsis breves en español.'

function formatearCatalogo(catalogo) {
  if (!Array.isArray(catalogo) || catalogo.length === 0) {
    return 'CATÁLOGO DEL USUARIO: vacío por el momento.'
  }

  const lineas = catalogo.map((pelicula) => {
    const sinopsis = String(pelicula.sinopsis ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 220)
    const base = `- Título: ${pelicula.titulo} | Año: ${pelicula.anio} | Director: ${pelicula.director} | Género: ${pelicula.genero} | Calificación: ${pelicula.calificacion}/5`
    return sinopsis ? `${base} | Sinopsis: ${sinopsis}` : base
  })

  return `CATÁLOGO DEL USUARIO:\n${lineas.join('\n')}`
}

function origenActual() {
  if (typeof window !== 'undefined' && window.location?.origin) return window.location.origin
  return 'http://localhost:5173'
}

function urlCompleta(url) {
  if (typeof window === 'undefined' || !window.location?.origin) return url
  try {
    return new URL(url, window.location.origin).href
  } catch {
    return url
  }
}

function mensajeErrorConexion() {
  const url = urlCompleta(OLLAMA_CHAT_URL)
  const base =
    `No se pudo conectar con Ollama en ${url}. Verifica que esté en ejecución con «ollama serve» ` +
    `y que el modelo «${OLLAMA_MODEL}» esté descargado con «ollama pull ${OLLAMA_MODEL}».`
  if (USA_PROXY) {
    return `${base} La petición pasa por el proxy de Vite (${url}); si sirves la app con otro servidor, define VITE_OLLAMA_URL en tu archivo .env.`
  }
  return `${base} Si el navegador bloquea la petición por CORS, inicia Ollama con OLLAMA_ORIGINS="${origenActual()}".`
}

function construirMensajes(historial, catalogo) {
  const tieneCatalogo = Array.isArray(catalogo) && catalogo.length > 0
  const reglas = tieneCatalogo
    ? 'Reglas: responde en máximo 3 frases cuando recomiendes. Recomienda solo películas que aparezcan en el catálogo y cita el título y el año.'
    : 'Reglas: el catálogo está vacío; indícalo brevemente y sugiere al usuario agregar películas.'

  const mensajes = [
    {
      role: 'system',
      content: `${SYSTEM_PROMPT}\n\n${formatearCatalogo(catalogo)}\n\n${reglas}`,
    },
  ]

  for (const mensaje of historial ?? []) {
    const role = mensaje?.role === 'assistant' ? 'assistant' : mensaje?.role === 'user' ? 'user' : null
    const content = typeof mensaje?.content === 'string' ? mensaje.content.trim() : ''
    if (role && content) mensajes.push({ role, content })
  }

  return mensajes
}

/**
 * Envía una conversación al endpoint /api/chat de Ollama sin streaming.
 */
async function chatOllama(messages) {
  const controlador = new AbortController()
  const temporizador = setTimeout(() => controlador.abort(), TIEMPO_MAXIMO_MS)

  let response
  try {
    response = await fetch(OLLAMA_CHAT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        messages,
        stream: false,
      }),
      signal: controlador.signal,
    })
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new Error(
        'Ollama tardó demasiado en responder. Inténtalo de nuevo o usa un modelo más ligero.',
      )
    }
    throw new Error(mensajeErrorConexion())
  } finally {
    clearTimeout(temporizador)
  }

  if (!response.ok) {
    let detalle = ''
    try {
      const dataError = await response.json()
      detalle = dataError?.error || dataError?.message || ''
    } catch {
      detalle = ''
    }

    if (response.status === 404 || /not found/i.test(detalle)) {
      throw new Error(
        `El modelo «${OLLAMA_MODEL}» no está disponible en Ollama. Descárgalo con «ollama pull ${OLLAMA_MODEL}» o cambia VITE_OLLAMA_MODEL en tu archivo .env.`,
      )
    }

    throw new Error(
      `Ollama respondió con un error (${response.status})${detalle ? `: ${detalle}` : '.'}`,
    )
  }

  let data
  try {
    data = await response.json()
  } catch {
    throw new Error('Ollama devolvió una respuesta que no se pudo interpretar.')
  }

  const contenido = data?.message?.content
  if (typeof contenido !== 'string' || !contenido.trim()) {
    throw new Error('Ollama devolvió una respuesta vacía. Inténtalo de nuevo.')
  }

  return contenido.trim()
}

/**
 * Pregunta al asistente usando el catálogo del usuario como contexto.
 */
async function preguntarAsistente({ historial = [], catalogo = [] } = {}) {
  return chatOllama(construirMensajes(historial, catalogo))
}

function limpiarSinopsis(texto) {
  return texto
    .replace(/^sinopsis\s*:\s*/i, '')
    .replace(/^["'«“]+|["'»”]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1000)
}

/**
 * Genera una sinopsis corta a partir del título y el año.
 */
async function describirPelicula({ titulo, anio }) {
  const tituloLimpio = String(titulo ?? '').trim()
  const anioNumerico = Number(anio)

  if (!tituloLimpio) {
    throw new Error('Escribe el título antes de pedir una sinopsis a la IA.')
  }
  if (!Number.isInteger(anioNumerico)) {
    throw new Error('Indica un año válido antes de pedir una sinopsis a la IA.')
  }

  const contenido = await chatOllama([
    { role: 'system', content: SYSTEM_PROMPT_SINOPSIS },
    {
      role: 'user',
      content:
        `Escribe una sinopsis breve en español (entre 2 y 3 frases, máximo 45 palabras) para la película ` +
        `«${tituloLimpio}» (${anioNumerico}). Describe la premisa sin destripar el final, sin empezar con ` +
        `el título y sin etiquetas. Si no conoces la película, propone una sinopsis coherente con el título y el año.`,
    },
  ])

  const sinopsis = limpiarSinopsis(contenido)
  if (!sinopsis) {
    throw new Error('Ollama devolvió una sinopsis vacía. Inténtalo de nuevo.')
  }
  return sinopsis
}

export { describirPelicula, preguntarAsistente }
