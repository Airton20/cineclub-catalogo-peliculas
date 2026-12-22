import { ref, watch } from 'vue'

const STORAGE_KEY = 'catalogo-peliculas:peliculas'
const STORAGE_KEY_SEMILLA = 'catalogo-peliculas:semilla'
const VERSION_SEMILLA = '2'
const ANIO_MINIMO = 1888

const peliculasEjemplo = [
  {
    id: 'ejemplo-matrix',
    titulo: 'Matrix',
    director: 'Hermanas Wachowski',
    anio: 1999,
    genero: 'Ciencia ficción',
    calificacion: 5,
    sinopsis:
      'Un programador informático descubre que la realidad que conoce es una simulación creada por máquinas y se une a una rebelión para liberar a la humanidad.',
    poster: '/posters/matrix.svg',
  },
  {
    id: 'ejemplo-laberinto-fauno',
    titulo: 'El laberinto del fauno',
    director: 'Guillermo del Toro',
    anio: 2006,
    genero: 'Fantasía',
    calificacion: 5,
    sinopsis:
      'En la España franquista de 1944, una niña llamada Ofelia encuentra un laberinto mágico y recibe del fauno una serie de pruebas para descubrir su verdadera identidad.',
    poster: '/posters/el-laberinto-del-fauno.svg',
  },
  {
    id: 'ejemplo-cinema-paradiso',
    titulo: 'Cinema Paradiso',
    director: 'Giuseppe Tornatore',
    anio: 1988,
    genero: 'Drama',
    calificacion: 5,
    sinopsis:
      'Salvatore, un director de cine ya adulto, recuerda su infancia en un pequeño pueblo siciliano y la amistad que lo unió al proyeccionista Alfredo.',
    poster: '/posters/cinema-paradiso.svg',
  },
  {
    id: 'ejemplo-interestelar',
    titulo: 'Interestelar',
    director: 'Christopher Nolan',
    anio: 2014,
    genero: 'Ciencia ficción',
    calificacion: 4,
    sinopsis:
      'Un grupo de astronautas atraviesa un agujero de gusano en busca de un nuevo hogar para la humanidad, mientras en la Tierra el tiempo se agota.',
    poster: '/posters/interestelar.svg',
  },
]

// Películas añadidas después de la primera versión del catálogo. Se agregan
// una sola vez a los navegadores que ya tenían películas guardadas.
const peliculasEjemploNuevas = [
  {
    id: 'ejemplo-el-padrino',
    titulo: 'El padrino',
    director: 'Francis Ford Coppola',
    anio: 1972,
    genero: 'Drama',
    calificacion: 5,
    sinopsis:
      'Don Vito Corleone, patriarca de una poderosa familia mafiosa de Nueva York, intenta transferir el control de su imperio a su hijo Michael mientras la violencia amenaza con destruir todo lo que ha construido.',
    poster: '/posters/el-padrino.svg',
  },
  {
    id: 'ejemplo-pulp-fiction',
    titulo: 'Pulp Fiction',
    director: 'Quentin Tarantino',
    anio: 1994,
    genero: 'Thriller',
    calificacion: 5,
    sinopsis:
      'Varias historias criminales se cruzan de forma inesperada en Los Ángeles: dos sicarios, la esposa de un gánster, un boxeador y una pareja de atracadores viven situaciones tan absurdas como peligrosas.',
    poster: '/posters/pulp-fiction.svg',
  },
  {
    id: 'ejemplo-viaje-chihiro',
    titulo: 'El viaje de Chihiro',
    director: 'Hayao Miyazaki',
    anio: 2001,
    genero: 'Animación',
    calificacion: 5,
    sinopsis:
      'Chihiro, una niña de diez años, queda atrapada en un mundo de espíritus tras la transformación de sus padres en cerdos y debe trabajar en unos baños mágicos para encontrar la forma de salvarlos.',
    poster: '/posters/el-viaje-de-chihiro.svg',
  },
  {
    id: 'ejemplo-parasitos',
    titulo: 'Parásitos',
    director: 'Bong Joon-ho',
    anio: 2019,
    genero: 'Thriller',
    calificacion: 5,
    sinopsis:
      'La familia Kim, con graves problemas económicos, se infiltra poco a poco en la acomodada casa de los Park, hasta que un descubrimiento inesperado desata un conflicto imparable.',
    poster: '/posters/parasitos.svg',
  },
  {
    id: 'ejemplo-senor-anillos',
    titulo: 'El señor de los anillos: La comunidad del anillo',
    director: 'Peter Jackson',
    anio: 2001,
    genero: 'Fantasía',
    calificacion: 5,
    sinopsis:
      'El joven hobbit Frodo Bolsón recibe la misión de destruir un anillo de poder capaz de someter a la Tierra Media, por lo que emprende un peligroso viaje junto a una comunidad de aliados.',
    poster: '/posters/el-senor-de-los-anillos.svg',
  },
  {
    id: 'ejemplo-ciudad-dios',
    titulo: 'Ciudad de Dios',
    director: 'Fernando Meirelles',
    anio: 2002,
    genero: 'Drama',
    calificacion: 4,
    sinopsis:
      'Buscapé, un joven fotógrafo de una favela de Río de Janeiro, narra cómo la violencia y el crimen organizado marcan la vida de sus habitantes desde los años sesenta hasta los ochenta.',
    poster: '/posters/ciudad-de-dios.svg',
  },
  {
    id: 'ejemplo-whiplash',
    titulo: 'Whiplash',
    director: 'Damien Chazelle',
    anio: 2014,
    genero: 'Drama',
    calificacion: 4,
    sinopsis:
      'Andrew Neiman, un joven baterista de jazz, ingresa en un conservatorio de élite donde el exigente profesor Terence Fletcher lo empuja al límite de su resistencia física y mental.',
    poster: '/posters/whiplash.svg',
  },
  {
    id: 'ejemplo-coco',
    titulo: 'Coco',
    director: 'Lee Unkrich',
    anio: 2017,
    genero: 'Animación',
    calificacion: 4,
    sinopsis:
      'Miguel, un niño apasionado por la música, viaja accidentalmente a la Tierra de los Muertos durante el Día de los Difuntos y busca la ayuda de sus antepasados para descubrir la verdad sobre su familia.',
    poster: '/posters/coco.svg',
  },
]

function anioMaximoPelicula() {
  return new Date().getFullYear()
}

function createId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `pelicula-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`
}

function normalizarPoster(valor) {
  const texto = String(valor ?? '').trim()
  if (!texto) return ''

  if (/^data:image\/[a-z0-9.+-]+;base64,/i.test(texto)) return texto
  if (/^\/posters\/[^?#]+$/i.test(texto)) return texto

  try {
    const url = new URL(texto)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : ''
  } catch {
    return ''
  }
}

function esAnioValido(valor) {
  return Number.isInteger(valor) && valor >= ANIO_MINIMO && valor <= anioMaximoPelicula()
}

function esCalificacionValida(valor) {
  return Number.isInteger(valor) && valor >= 1 && valor <= 5
}

function normalizarPelicula(entrada = {}) {
  const anio = Number(entrada.anio)
  const calificacion = Number(entrada.calificacion)

  return {
    id: typeof entrada.id === 'string' && entrada.id ? entrada.id : createId(),
    titulo: String(entrada.titulo ?? '').trim(),
    director: String(entrada.director ?? '').trim(),
    anio: esAnioValido(anio) ? anio : null,
    genero: String(entrada.genero ?? '').trim(),
    calificacion: esCalificacionValida(calificacion) ? calificacion : null,
    sinopsis: String(entrada.sinopsis ?? '').trim(),
    poster: normalizarPoster(entrada.poster),
  }
}

function esPeliculaCompleta(pelicula) {
  return Boolean(
    pelicula.titulo &&
      pelicula.director &&
      pelicula.anio &&
      pelicula.genero &&
      pelicula.calificacion &&
      pelicula.sinopsis,
  )
}

function clonarEjemplos(lista = peliculasEjemplo) {
  return lista.map((pelicula) => ({ ...pelicula }))
}

function cargarPeliculas() {
  try {
    const guardado = localStorage.getItem(STORAGE_KEY)
    if (!guardado) return clonarEjemplos()

    const parsed = JSON.parse(guardado)
    if (!Array.isArray(parsed)) return clonarEjemplos()

    const postersEjemplo = Object.fromEntries(
      [...peliculasEjemplo, ...peliculasEjemploNuevas].map((pelicula) => [
        pelicula.id,
        pelicula.poster,
      ]),
    )

    let cargadas = parsed
      .filter((entrada) => entrada && typeof entrada === 'object')
      .map((entrada) => {
        const pelicula = normalizarPelicula(entrada)
        // Rellena el póster de las películas de ejemplo antiguas que se
        // guardaron sin imagen antes de existir la carpeta public/posters.
        if (!pelicula.poster && postersEjemplo[pelicula.id]) {
          pelicula.poster = postersEjemplo[pelicula.id]
        }
        return pelicula
      })
      .filter(esPeliculaCompleta)

    // Migración única: añade las 8 películas nuevas a catálogos ya guardados.
    if (localStorage.getItem(STORAGE_KEY_SEMILLA) !== VERSION_SEMILLA) {
      const idsExistentes = new Set(cargadas.map((pelicula) => pelicula.id))
      const titulosExistentes = new Set(
        cargadas.map((pelicula) => `${pelicula.titulo.toLowerCase()}|${pelicula.anio}`),
      )
      const nuevas = clonarEjemplos(peliculasEjemploNuevas).filter(
        (pelicula) =>
          !idsExistentes.has(pelicula.id) &&
          !titulosExistentes.has(`${pelicula.titulo.toLowerCase()}|${pelicula.anio}`),
      )
      cargadas = [...cargadas, ...nuevas]
      localStorage.setItem(STORAGE_KEY_SEMILLA, VERSION_SEMILLA)
    }

    return cargadas
  } catch (error) {
    console.warn('No se pudo leer el catálogo guardado; se usan películas de ejemplo.', error)
    return clonarEjemplos()
  }
}

function guardarPeliculas(lista) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lista))
  } catch (error) {
    console.warn('No se pudo guardar el catálogo en localStorage.', error)
  }
}

const peliculas = ref(cargarPeliculas())

guardarPeliculas(peliculas.value)

watch(
  peliculas,
  (valor) => {
    guardarPeliculas(valor)
  },
  { deep: true },
)

function agregarPelicula(datos) {
  const pelicula = normalizarPelicula({ ...datos, id: createId() })
  peliculas.value = [...peliculas.value, pelicula]
  return pelicula
}

function actualizarPelicula(id, cambios) {
  const actual = peliculas.value.find((pelicula) => pelicula.id === id)
  if (!actual) return null

  const actualizada = normalizarPelicula({ ...actual, ...cambios, id })
  peliculas.value = peliculas.value.map((pelicula) =>
    pelicula.id === id ? actualizada : pelicula,
  )
  return actualizada
}

function eliminarPelicula(id) {
  const existe = peliculas.value.some((pelicula) => pelicula.id === id)
  if (!existe) return false

  peliculas.value = peliculas.value.filter((pelicula) => pelicula.id !== id)
  return true
}

export {
  ANIO_MINIMO,
  agregarPelicula,
  actualizarPelicula,
  anioMaximoPelicula,
  eliminarPelicula,
  peliculas,
}
