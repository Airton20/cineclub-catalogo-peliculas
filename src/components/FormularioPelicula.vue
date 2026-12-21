<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { ANIO_MINIMO, anioMaximoPelicula } from '../composables/usePeliculas'
import { describirPelicula } from '../services/ollama'

const props = defineProps({
  pelicula: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['guardar', 'cancelar'])

const generosSugeridos = [
  'Acción',
  'Animación',
  'Aventura',
  'Ciencia ficción',
  'Comedia',
  'Documental',
  'Drama',
  'Fantasía',
  'Misterio',
  'Musical',
  'Romance',
  'Terror',
  'Thriller',
  'Western',
]

const opcionesCalificacion = [
  { valor: 1, etiqueta: '1 · Muy mala' },
  { valor: 2, etiqueta: '2 · Mala' },
  { valor: 3, etiqueta: '3 · Regular' },
  { valor: 4, etiqueta: '4 · Buena' },
  { valor: 5, etiqueta: '5 · Excelente' },
]

const anioMaximo = anioMaximoPelicula()

const crearFormularioVacio = () => ({
  titulo: '',
  director: '',
  anio: '',
  genero: '',
  calificacion: '',
  sinopsis: '',
  poster: '',
})

const form = reactive(crearFormularioVacio())
const errors = reactive({})
const submitted = ref(false)
const generandoSinopsis = ref(false)
const errorIa = ref('')
const inputArchivo = ref(null)
const procesandoImagen = ref(false)

const MAX_ARCHIVO_BYTES = 8 * 1024 * 1024
const POSTER_ANCHO_MAX = 480
const POSTER_ALTO_MAX = 720

let solicitudIa = 0

const esEdicion = computed(() => Boolean(props.pelicula))

const puedeDescribirConIa = computed(() => {
  if (!form.titulo.trim()) return false
  if (form.anio === '' || form.anio === null) return false

  const anio = Number(form.anio)
  return Number.isInteger(anio) && anio >= ANIO_MINIMO && anio <= anioMaximo
})

function clearErrors() {
  Object.keys(errors).forEach((key) => {
    delete errors[key]
  })
}

function esPosterValido(texto) {
  return /^data:image\/[a-z0-9.+-]+;base64,/i.test(texto) || /^https?:\/\//i.test(texto)
}

function leerArchivoComoDataUrl(archivo) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader()
    lector.onload = () => resolve(String(lector.result ?? ''))
    lector.onerror = () => reject(new Error('No se pudo leer el archivo.'))
    lector.readAsDataURL(archivo)
  })
}

function cargarImagen(dataUrl) {
  return new Promise((resolve, reject) => {
    const imagen = new Image()
    imagen.onload = () => resolve(imagen)
    imagen.onerror = () => reject(new Error('La imagen no es válida.'))
    imagen.src = dataUrl
  })
}

async function comprimirImagen(archivo) {
  const dataUrl = await leerArchivoComoDataUrl(archivo)
  const imagen = await cargarImagen(dataUrl)

  const escala = Math.min(
    1,
    POSTER_ANCHO_MAX / (imagen.naturalWidth || 1),
    POSTER_ALTO_MAX / (imagen.naturalHeight || 1),
  )
  const ancho = Math.max(1, Math.round((imagen.naturalWidth || 1) * escala))
  const alto = Math.max(1, Math.round((imagen.naturalHeight || 1) * escala))

  const lienzo = document.createElement('canvas')
  lienzo.width = ancho
  lienzo.height = alto
  const contexto = lienzo.getContext('2d')
  contexto.fillStyle = '#0a0909'
  contexto.fillRect(0, 0, ancho, alto)
  contexto.drawImage(imagen, 0, 0, ancho, alto)

  return lienzo.toDataURL('image/jpeg', 0.78)
}

async function handleArchivo(event) {
  const archivo = event.target.files?.[0]
  if (!archivo) return

  delete errors.poster

  if (!archivo.type.startsWith('image/')) {
    errors.poster = 'Selecciona un archivo de imagen (JPG, PNG, WebP…).'
    event.target.value = ''
    return
  }

  if (archivo.size > MAX_ARCHIVO_BYTES) {
    errors.poster = 'La imagen es demasiado grande (máximo 8 MB).'
    event.target.value = ''
    return
  }

  procesandoImagen.value = true
  try {
    form.poster = await comprimirImagen(archivo)
  } catch {
    errors.poster = 'No se pudo procesar la imagen. Prueba con otro archivo.'
  } finally {
    procesandoImagen.value = false
    if (inputArchivo.value) inputArchivo.value.value = ''
  }
}

function quitarPoster() {
  form.poster = ''
  delete errors.poster
  if (inputArchivo.value) inputArchivo.value.value = ''
}

function validate() {
  clearErrors()

  const titulo = form.titulo.trim()
  const director = form.director.trim()
  const genero = form.genero.trim()
  const sinopsis = form.sinopsis.trim()
  const poster = form.poster.trim()

  if (!titulo) {
    errors.titulo = 'El título es obligatorio.'
  } else if (titulo.length > 120) {
    errors.titulo = 'El título no puede superar los 120 caracteres.'
  }

  if (!director) {
    errors.director = 'El director es obligatorio.'
  } else if (director.length > 100) {
    errors.director = 'El director no puede superar los 100 caracteres.'
  }

  if (form.anio === '' || form.anio === null) {
    errors.anio = 'El año es obligatorio.'
  } else {
    const anio = Number(form.anio)
    if (!Number.isInteger(anio)) {
      errors.anio = 'El año debe ser un número entero.'
    } else if (anio < ANIO_MINIMO || anio > anioMaximo) {
      errors.anio = `El año debe estar entre ${ANIO_MINIMO} y ${anioMaximo}.`
    }
  }

  if (!genero) {
    errors.genero = 'El género es obligatorio.'
  } else if (genero.length > 40) {
    errors.genero = 'El género no puede superar los 40 caracteres.'
  }

  if (form.calificacion === '' || form.calificacion === null) {
    errors.calificacion = 'Selecciona una calificación.'
  } else {
    const calificacion = Number(form.calificacion)
    if (!Number.isInteger(calificacion) || calificacion < 1 || calificacion > 5) {
      errors.calificacion = 'La calificación debe ser un número entero entre 1 y 5.'
    }
  }

  if (!sinopsis) {
    errors.sinopsis = 'La sinopsis es obligatoria.'
  } else if (sinopsis.length > 1000) {
    errors.sinopsis = 'La sinopsis no puede superar los 1000 caracteres.'
  }

  if (poster && !esPosterValido(poster)) {
    errors.poster = 'La imagen del póster no es válida. Vuelve a seleccionarla.'
  }

  return Object.keys(errors).length === 0
}

function handleSubmit() {
  submitted.value = true
  if (!validate()) return

  emit('guardar', {
    titulo: form.titulo.trim(),
    director: form.director.trim(),
    anio: Number(form.anio),
    genero: form.genero.trim(),
    calificacion: Number(form.calificacion),
    sinopsis: form.sinopsis.trim(),
    poster: form.poster.trim(),
  })

  submitted.value = false
  Object.assign(form, crearFormularioVacio())
  clearErrors()
}

function handleInput() {
  if (errorIa.value) errorIa.value = ''
  if (submitted.value) validate()
}

function handleCancel() {
  submitted.value = false
  clearErrors()
  errorIa.value = ''
  emit('cancelar')
}

async function handleDescribirIa() {
  if (generandoSinopsis.value || !puedeDescribirConIa.value) return

  const solicitud = ++solicitudIa
  generandoSinopsis.value = true
  errorIa.value = ''

  try {
    const sinopsis = await describirPelicula({ titulo: form.titulo, anio: form.anio })
    if (solicitud !== solicitudIa) return

    form.sinopsis = sinopsis
    if (submitted.value) validate()
  } catch (fallo) {
    if (solicitud !== solicitudIa) return
    errorIa.value = fallo?.message || 'No se pudo generar la sinopsis con IA.'
  } finally {
    if (solicitud === solicitudIa) generandoSinopsis.value = false
  }
}

watch(
  () => props.pelicula,
  (pelicula) => {
    solicitudIa += 1
    generandoSinopsis.value = false
    procesandoImagen.value = false
    errorIa.value = ''
    submitted.value = false
    clearErrors()
    if (inputArchivo.value) inputArchivo.value.value = ''

    if (pelicula) {
      Object.assign(form, {
        titulo: pelicula.titulo ?? '',
        director: pelicula.director ?? '',
        anio: pelicula.anio ?? '',
        genero: pelicula.genero ?? '',
        calificacion: pelicula.calificacion ?? '',
        sinopsis: pelicula.sinopsis ?? '',
        poster: pelicula.poster ?? '',
      })
    } else {
      Object.assign(form, crearFormularioVacio())
    }
  },
  { immediate: true },
)
</script>

<template>
  <form class="pelicula-form" novalidate @submit.prevent="handleSubmit" @input="handleInput">
    <div class="form-grid">
      <div class="field field--full" :class="{ 'field--invalid': errors.titulo }">
        <label for="pelicula-titulo">Título <span class="required">*</span></label>
        <input
          id="pelicula-titulo"
          v-model="form.titulo"
          type="text"
          autocomplete="off"
          maxlength="120"
          placeholder="Ej. El viaje de Chihiro"
          :aria-invalid="Boolean(errors.titulo)"
          :aria-describedby="errors.titulo ? 'error-titulo' : undefined"
        />
        <p v-if="errors.titulo" id="error-titulo" class="error">{{ errors.titulo }}</p>
      </div>

      <div class="field" :class="{ 'field--invalid': errors.director }">
        <label for="pelicula-director">Director <span class="required">*</span></label>
        <input
          id="pelicula-director"
          v-model="form.director"
          type="text"
          autocomplete="off"
          maxlength="100"
          placeholder="Ej. Hayao Miyazaki"
          :aria-invalid="Boolean(errors.director)"
          :aria-describedby="errors.director ? 'error-director' : undefined"
        />
        <p v-if="errors.director" id="error-director" class="error">{{ errors.director }}</p>
      </div>

      <div class="field" :class="{ 'field--invalid': errors.anio }">
        <label for="pelicula-anio">Año <span class="required">*</span></label>
        <input
          id="pelicula-anio"
          v-model="form.anio"
          type="number"
          inputmode="numeric"
          :min="ANIO_MINIMO"
          :max="anioMaximo"
          step="1"
          placeholder="Ej. 2001"
          :aria-invalid="Boolean(errors.anio)"
          :aria-describedby="errors.anio ? 'error-anio' : undefined"
        />
        <p v-if="errors.anio" id="error-anio" class="error">{{ errors.anio }}</p>
      </div>

      <div class="field" :class="{ 'field--invalid': errors.genero }">
        <label for="pelicula-genero">Género <span class="required">*</span></label>
        <input
          id="pelicula-genero"
          v-model="form.genero"
          type="text"
          list="generos-sugeridos"
          autocomplete="off"
          maxlength="40"
          placeholder="Ej. Animación"
          :aria-invalid="Boolean(errors.genero)"
          :aria-describedby="errors.genero ? 'error-genero' : undefined"
        />
        <datalist id="generos-sugeridos">
          <option v-for="genero in generosSugeridos" :key="genero" :value="genero" />
        </datalist>
        <p v-if="errors.genero" id="error-genero" class="error">{{ errors.genero }}</p>
      </div>

      <div class="field" :class="{ 'field--invalid': errors.calificacion }">
        <label for="pelicula-calificacion">Calificación <span class="required">*</span></label>
        <select
          id="pelicula-calificacion"
          v-model="form.calificacion"
          :aria-invalid="Boolean(errors.calificacion)"
          :aria-describedby="errors.calificacion ? 'error-calificacion' : undefined"
        >
          <option value="">Selecciona una calificación</option>
          <option
            v-for="opcion in opcionesCalificacion"
            :key="opcion.valor"
            :value="opcion.valor"
          >
            {{ opcion.etiqueta }}
          </option>
        </select>
        <p v-if="errors.calificacion" id="error-calificacion" class="error">
          {{ errors.calificacion }}
        </p>
      </div>

      <div class="field field--full" :class="{ 'field--invalid': errors.sinopsis }">
        <div class="field-head">
          <label for="pelicula-sinopsis">Sinopsis <span class="required">*</span></label>
          <button
            type="button"
            class="btn btn--ghost btn--sm btn-ia"
            :disabled="generandoSinopsis || !puedeDescribirConIa"
            :title="
              puedeDescribirConIa
                ? 'Genera una sinopsis breve con Ollama a partir del título y el año'
                : 'Completa el título y un año válido para usar la IA'
            "
            @click="handleDescribirIa"
          >
            <svg
              viewBox="0 0 24 24"
              width="15"
              height="15"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M12 3l1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8L5.5 9.5l4.8-1.7L12 3z" />
              <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z" />
            </svg>
            {{ generandoSinopsis ? 'Generando…' : 'Describir con IA' }}
          </button>
        </div>
        <textarea
          id="pelicula-sinopsis"
          v-model="form.sinopsis"
          rows="4"
          maxlength="1000"
          placeholder="Breve resumen de la trama…"
          :aria-invalid="Boolean(errors.sinopsis)"
          :aria-describedby="errors.sinopsis ? 'error-sinopsis' : undefined"
        ></textarea>
        <p v-if="errors.sinopsis" id="error-sinopsis" class="error">{{ errors.sinopsis }}</p>
        <p v-if="errorIa" class="error error--ia" role="alert">{{ errorIa }}</p>
        <p v-else-if="generandoSinopsis" class="ia-hint" role="status">
          Ollama está redactando una sinopsis breve…
        </p>
        <p v-else-if="!puedeDescribirConIa" class="ia-hint">
          Completa el título y un año válido para generar la sinopsis con IA.
        </p>
      </div>

      <div class="field field--full" :class="{ 'field--invalid': errors.poster }">
        <label for="pelicula-poster">Póster (imagen opcional)</label>
        <div class="poster-upload">
          <div class="poster-preview" :class="{ 'poster-preview--con-imagen': form.poster }">
            <img v-if="form.poster" :src="form.poster" alt="Vista previa del póster" />
            <span v-else class="poster-preview-icono" aria-hidden="true">🎞️</span>
          </div>
          <div class="poster-controles">
            <input
              id="pelicula-poster"
              ref="inputArchivo"
              class="sr-only"
              type="file"
              accept="image/*"
              :aria-invalid="Boolean(errors.poster)"
              :aria-describedby="errors.poster ? 'error-poster' : undefined"
              @change="handleArchivo"
            />
            <div class="poster-botones">
              <label for="pelicula-poster" class="btn btn--ghost btn--sm poster-boton">
                {{ form.poster ? 'Cambiar imagen' : 'Elegir imagen' }}
              </label>
              <button
                v-if="form.poster"
                type="button"
                class="btn btn--danger btn--sm"
                @click="quitarPoster"
              >
                Quitar
              </button>
            </div>
            <p class="ia-hint">
              {{
                procesandoImagen
                  ? 'Procesando imagen…'
                  : 'Elige una imagen desde tu dispositivo. Se guarda en este navegador.'
              }}
            </p>
          </div>
        </div>
        <p v-if="errors.poster" id="error-poster" class="error">{{ errors.poster }}</p>
      </div>
    </div>

    <div class="form-actions">
      <button type="submit" class="btn">{{ esEdicion ? 'Guardar cambios' : 'Agregar película' }}</button>
      <button type="button" class="btn btn--ghost" @click="handleCancel">Cancelar</button>
    </div>
  </form>
</template>

<style scoped>
.pelicula-form {
  display: flex;
  flex-direction: column;
  gap: 1.05rem;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.9rem;
}

.field--full {
  grid-column: 1 / -1;
}

.field-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.45rem;
}

.btn-ia {
  color: var(--accent-strong);
  border-color: var(--accent-border);
  background-color: var(--accent-bg);
  background-image: none;
}

.btn-ia:hover:not(:disabled) {
  background-color: var(--accent);
  border-color: var(--accent);
  color: var(--accent-contrast);
}

.form-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
  padding-top: 0.15rem;
}

.form-actions .btn[type='submit'] {
  flex: 1 1 auto;
}

.error--ia {
  padding: 0.55rem 0.7rem;
  border-radius: var(--radius-sm);
  border-left: 3px solid var(--danger);
  background: var(--danger-bg);
}

.ia-hint {
  font-size: 0.76rem;
  line-height: 1.45;
  color: var(--text-soft);
}

.required {
  color: var(--accent);
}

.poster-upload {
  display: flex;
  align-items: center;
  gap: 0.9rem;
  padding: 0.75rem;
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-md);
  background: var(--surface-alt);
}

.poster-preview {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 72px;
  height: 104px;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--poster-fallback);
}

.poster-preview img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.poster-preview-icono {
  font-size: 1.6rem;
  opacity: 0.85;
}

.poster-controles {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  min-width: 0;
}

.poster-botones {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.poster-boton {
  cursor: pointer;
}

#pelicula-poster:focus-visible + .poster-botones .poster-boton {
  outline: 3px solid var(--accent-border);
  outline-offset: 2px;
}

@media (max-width: 520px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
