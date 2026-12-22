const OLLAMA_URL_CONFIGURADA = import.meta.env.VITE_OLLAMA_URL?.trim()

function esHostLocal(hostname) {
  return ['localhost', '127.0.0.1', '::1', '[::1]'].includes(hostname)
}

function esOrigenLocal() {
  if (typeof window === 'undefined' || !window.location?.hostname) return true
  return esHostLocal(window.location.hostname)
}

function esUrlLocal(url) {
  const texto = String(url ?? '').trim()
  if (!texto) return true
  // Una ruta relativa (p. ej. /ollama/api/chat) usa el proxy de Vite hacia 127.0.0.1.
  if (texto.startsWith('/')) return true

  try {
    return esHostLocal(new URL(texto).hostname)
  } catch {
    return false
  }
}

// En localhost se llama directo a Ollama; desde otros orígenes (p. ej. la IP de
// la red local) se usa el proxy /ollama de Vite (vite.config.js), que reenvía a
// Ollama en 127.0.0.1. Así no hace falta exponer Ollama ni configurar CORS.
const ORIGEN_LOCAL = esOrigenLocal()
const USA_PROXY = !OLLAMA_URL_CONFIGURADA && !ORIGEN_LOCAL
const OLLAMA_CHAT_URL =
  OLLAMA_URL_CONFIGURADA ||
  (ORIGEN_LOCAL ? 'http://localhost:11434/api/chat' : '/ollama/api/chat')
const OLLAMA_MODEL = import.meta.env.VITE_OLLAMA_MODEL?.trim() || 'qwen2.5-coder:1.5b'
// Si no se configuró VITE_OLLAMA_URL, siempre es local (localhost o proxy de Vite).
const OLLAMA_ES_LOCAL = OLLAMA_URL_CONFIGURADA ? esUrlLocal(OLLAMA_URL_CONFIGURADA) : true
const TIEMPO_MAXIMO_MS = 120_000

function obtenerInfoOllama() {
  return {
    esLocal: OLLAMA_ES_LOCAL,
    usaProxy: USA_PROXY,
    modelo: OLLAMA_MODEL,
    url: OLLAMA_CHAT_URL,
  }
}

const SYSTEM_PROMPT =
  'Eres un asistente experto en cine. Recomienda películas basándote en el catálogo del usuario y responde en español'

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

function analizarCatalogo(catalogo) {
  const lista = Array.isArray(catalogo) ? catalogo.filter(Boolean) : []
  const total = lista.length
  const max = total
    ? Math.max(...lista.map((pelicula) => Number(pelicula.calificacion) || 0))
    : 0
  const mejores = total
    ? lista.filter((pelicula) => (Number(pelicula.calificacion) || 0) === max)
    : []

  return { lista, total, max, mejores }
}

function nombresPeliculas(lista) {
  return lista.map((pelicula) => `«${pelicula.titulo}»`).join(', ')
}

function formatearResumen(catalogo) {
  const { lista, total, max, mejores } = analizarCatalogo(catalogo)
  if (!total) return 'RESUMEN ACTUAL: 0 películas en el catálogo.'

  const listado = lista
    .map((pelicula) => `«${pelicula.titulo}» (${pelicula.anio}, ${pelicula.calificacion}/5)`)
    .join('; ')

  let mejor
  if (max === 5) {
    mejor =
      mejores.length > 1
        ? `Hay ${mejores.length} películas con 5 estrellas (las mejores calificadas): ${nombresPeliculas(mejores)}.`
        : `La mejor calificada es ${nombresPeliculas(mejores)} con 5 estrellas.`
  } else {
    mejor =
      mejores.length > 1
        ? `Ninguna tiene 5 estrellas; las mejor calificadas tienen ${max}/5: ${nombresPeliculas(mejores)}.`
        : `Ninguna tiene 5 estrellas; la mejor calificada es ${nombresPeliculas(mejores)} con ${max}/5.`
  }

  return [
    'RESUMEN ACTUAL:',
    `- Total: ${total} ${total === 1 ? 'película' : 'películas'}.`,
    `- Películas: ${listado}.`,
    `- Mejor calificación: ${mejor}`,
  ].join('\n')
}

function normalizarConsulta(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

/**
 * Responde localmente consultas sencillas sobre el catálogo (conteo, listado y
 * mejor calificación) para que el resultado sea exacto y se actualice al
 * instante cuando se agregan o eliminan películas. Devuelve null si la
 * consulta debe ir al modelo de Ollama.
 */
function responderConsultaCatalogo(texto, catalogo) {
  const consulta = normalizarConsulta(texto)
  if (!consulta) return null

  const { lista, total, max, mejores } = analizarCatalogo(catalogo)

  const preguntaMejor =
    /\b(mejor|mejores|calificacion|calificada|calificadas|estrellas?|puntuacion|puntaje)\b/.test(consulta) &&
    /\b(pelicula|peliculas|tengo|hay|cartelera|catalogo|mejor|mejores|calificada|calificadas|estrellas?|tiene)\b/.test(
      consulta,
    )

  if (preguntaMejor) {
    if (!total) {
      return 'No tienes películas en tu cartelera (0 películas), así que no hay ninguna calificada.'
    }

    const mencionada = lista.find((pelicula) =>
      consulta.includes(normalizarConsulta(pelicula.titulo)),
    )
    if (
      mencionada &&
      /\b(estrellas?|calificacion|puntuacion|puntaje)\b/.test(consulta) &&
      !/\b(mejor|mejores)\b/.test(consulta)
    ) {
      return `«${mencionada.titulo}» tiene ${mencionada.calificacion}/5 estrellas.`
    }

    if (max === 5) {
      return mejores.length > 1
        ? `Hay ${mejores.length} películas con 5 estrellas: ${nombresPeliculas(mejores)}. Son las mejores calificadas de tu cartelera.`
        : `${nombresPeliculas(mejores)} es la mejor calificada de tu cartelera con 5 estrellas.`
    }

    return mejores.length > 1
      ? `Ninguna de tus ${total} películas tiene 5 estrellas. Las mejor calificadas tienen ${max}/5: ${nombresPeliculas(mejores)}.`
      : `Ninguna de tus ${total} películas tiene 5 estrellas. La mejor calificada es ${nombresPeliculas(mejores)} con ${max}/5.`
  }

  const preguntaCantidad =
    /\b(cuantas?|cuantos|total|numero)\b/.test(consulta) &&
    /\b(peliculas?|tengo|hay|cartelera|catalogo)\b/.test(consulta)

  const preguntaListado =
    /\b(peliculas?|cartelera|catalogo)\b/.test(consulta) &&
    /\b(que|cuales|lista|listar|listame|dime|muestra|muestrame|tengo|hay)\b/.test(consulta) &&
    !/\b(mejor|mejores|estrellas?|calificacion|recomienda|genero)\b/.test(consulta)

  if (preguntaCantidad || preguntaListado) {
    if (!total) return 'No tienes películas en tu cartelera (0 películas).'
    return `Tienes ${total} ${total === 1 ? 'película' : 'películas'}: ${nombresPeliculas(lista)}.`
  }

  return null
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
  const lista = Array.isArray(catalogo) ? catalogo : []
  const reglas = [
    'Usa exclusivamente el RESUMEN ACTUAL y el CATÁLOGO DEL USUARIO para responder sobre la cartelera.',
    `Modelo de IA en uso: ${OLLAMA_MODEL}.`,
    'Si te preguntan cuántas películas hay, responde con el total exacto y enumera sus títulos. Si te preguntan cuál es la mejor calificada o por las estrellas, respeta el apartado «Mejor calificación»: si hay varias con 5 estrellas dilo y nómbralas; si ninguna tiene 5 estrellas, indica las de mayor calificación. Si te preguntan qué modelo, versión o IA eres, responde exactamente con el modelo indicado.',
    'Si te piden recomendaciones o un listado, usa solo las películas del catálogo actual y cita el título y el año. Responde en máximo 3 frases cuando recomiendes.',
    'Si en mensajes anteriores se mencionó otro total, modelo o calificación, ignóralo y usa siempre los datos actuales.',
  ].join(' ')

  const mensajes = [
    {
      role: 'system',
      content: `${SYSTEM_PROMPT}\n\n${formatearResumen(lista)}\n\n${formatearCatalogo(lista)}\n\n${reglas}`,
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

export { obtenerInfoOllama, preguntarAsistente, responderConsultaCatalogo }
