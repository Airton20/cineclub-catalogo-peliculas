<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { ANIO_MINIMO, anioMaximoPelicula } from '../composables/usePeliculas'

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

const etiquetasCalificacion = {
  1: '1 · Muy mala',
  2: '2 · Mala',
  3: '3 · Regular',
  4: '4 · Buena',
  5: '5 · Excelente',
}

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
const hoverEstrella = ref(0)
const starPickerRef = ref(null)
const inputArchivo = ref(null)
const procesandoFoto = ref(false)

const esEdicion = computed(() => Boolean(props.pelicula))

const calificacionActiva = computed(() => hoverEstrella.value || Number(form.calificacion) || 0)

const etiquetaCalificacionActual = computed(
  () => etiquetasCalificacion[calificacionActiva.value] || 'Selecciona de 1 a 5 estrellas',
)

function clearErrors() {
  Object.keys(errors).forEach((key) => {
    delete errors[key]
  })
}

function esPosterValido(texto) {
  return /^data:image\/[a-z0-9.+-]+;base64,/i.test(texto)
}

function leerArchivoComoDataUrl(archivo) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader()
    lector.onload = () => resolve(String(lector.result ?? ''))
    lector.onerror = () => reject(new Error('No se pudo leer la imagen.'))
    lector.readAsDataURL(archivo)
  })
}

function cargarImagen(src) {
  return new Promise((resolve, reject) => {
    const imagen = new Image()
    imagen.onload = () => resolve(imagen)
    imagen.onerror = () => reject(new Error('El archivo no es una imagen válida.'))
    imagen.src = src
  })
}

async function optimizarImagen(archivo) {
  const dataUrl = await leerArchivoComoDataUrl(archivo)
  const imagen = await cargarImagen(dataUrl)

  const maxAncho = 600
  const maxAlto = 900
  const escala = Math.min(1, maxAncho / imagen.naturalWidth, maxAlto / imagen.naturalHeight)
  const ancho = Math.max(1, Math.round(imagen.naturalWidth * escala))
  const alto = Math.max(1, Math.round(imagen.naturalHeight * escala))

  const canvas = document.createElement('canvas')
  canvas.width = ancho
  canvas.height = alto
  const contexto = canvas.getContext('2d')
  if (!contexto) return dataUrl

  contexto.drawImage(imagen, 0, 0, ancho, alto)
  const webp = canvas.toDataURL('image/webp', 0.82)
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.82)
}

function abrirSelectorArchivo() {
  inputArchivo.value?.click()
}

async function handleArchivoPoster(event) {
  const archivo = event.target.files?.[0]
  event.target.value = ''
  if (!archivo) return

  delete errors.poster

  if (!archivo.type.startsWith('image/')) {
    errors.poster = 'Selecciona un archivo de imagen válido.'
    return
  }
  if (archivo.size > 10 * 1024 * 1024) {
    errors.poster = 'La imagen no puede superar los 10 MB.'
    return
  }

  procesandoFoto.value = true
  try {
    form.poster = await optimizarImagen(archivo)
    if (submitted.value) validate()
  } catch (fallo) {
    errors.poster = fallo?.message || 'No se pudo cargar la imagen. Inténtalo de nuevo.'
  } finally {
    procesandoFoto.value = false
  }
}

function quitarPoster() {
  form.poster = ''
  delete errors.poster
}

function seleccionarCalificacion(valor) {
  form.calificacion = valor
  delete errors.calificacion
  if (submitted.value) validate()
}

const teclasCalificacion = new Set(['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'])

function manejarTeclaCalificacion(event) {
  if (!teclasCalificacion.has(event.key)) return
  event.preventDefault()

  const actual = Number(form.calificacion) || 1
  let siguiente = actual

  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
    siguiente = actual >= 5 ? 1 : actual + 1
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
    siguiente = actual <= 1 ? 5 : actual - 1
  } else if (event.key === 'Home') {
    siguiente = 1
  } else if (event.key === 'End') {
    siguiente = 5
  }

  seleccionarCalificacion(siguiente)
  nextTick(() => {
    starPickerRef.value?.querySelector(`[data-valor="${siguiente}"]`)?.focus()
  })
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
  if (submitted.value) validate()
}

function handleCancel() {
  submitted.value = false
  clearErrors()
  emit('cancelar')
}

watch(
  () => props.pelicula,
  (pelicula) => {
    procesandoFoto.value = false
    hoverEstrella.value = 0
    submitted.value = false
    clearErrors()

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
        <label id="pelicula-calificacion-label">Calificación <span class="required">*</span></label>
        <div
          ref="starPickerRef"
          class="star-picker"
          role="radiogroup"
          aria-labelledby="pelicula-calificacion-label"
          @mouseleave="hoverEstrella = 0"
          @keydown="manejarTeclaCalificacion"
        >
          <button
            v-for="valor in 5"
            :key="valor"
            type="button"
            role="radio"
            class="star-btn"
            :class="{ 'star-btn--on': valor <= calificacionActiva }"
            :data-valor="valor"
            :tabindex="(Number(form.calificacion) || 1) === valor ? 0 : -1"
            :aria-checked="Number(form.calificacion) === valor"
            :aria-label="etiquetasCalificacion[valor]"
            @mouseenter="hoverEstrella = valor"
            @focus="hoverEstrella = valor"
            @blur="hoverEstrella = 0"
            @click="seleccionarCalificacion(valor)"
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
              <path d="m12 2.4 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.2l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.4z" />
            </svg>
          </button>
          <span class="star-label">{{ etiquetaCalificacionActual }}</span>
        </div>
        <p v-if="errors.calificacion" id="error-calificacion" class="error">
          {{ errors.calificacion }}
        </p>
      </div>

      <div class="field field--full" :class="{ 'field--invalid': errors.sinopsis }">
        <div class="field-head">
          <label for="pelicula-sinopsis">Sinopsis <span class="required">*</span></label>
          <span class="char-count" aria-live="polite">{{ form.sinopsis.length }} / 1000</span>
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
      </div>

      <div class="field field--full" :class="{ 'field--invalid': errors.poster }">
        <div class="field-head">
          <label id="pelicula-poster-label">Póster (opcional)</label>
          <button
            v-if="form.poster"
            type="button"
            class="btn btn--ghost btn--sm"
            @click="quitarPoster"
          >
            Quitar foto
          </button>
        </div>
        <div class="poster-uploader">
          <div v-if="form.poster" class="poster-preview">
            <img :src="form.poster" alt="Vista previa del póster seleccionado" />
          </div>
          <div class="poster-uploader-acciones">
            <button
              type="button"
              class="btn btn--ghost"
              :disabled="procesandoFoto"
              @click="abrirSelectorArchivo"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 16V4M7 9l5-5 5 5" />
                <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
              </svg>
              {{
                procesandoFoto
                  ? 'Procesando imagen…'
                  : form.poster
                    ? 'Cambiar foto'
                    : 'Elegir foto de tu dispositivo'
              }}
            </button>
            <p class="field-hint">
              JPG, PNG, WebP, GIF o AVIF (máx. 10 MB). La imagen se optimiza y se guarda en este navegador.
            </p>
            <input
              ref="inputArchivo"
              type="file"
              accept="image/*"
              class="sr-only"
              aria-labelledby="pelicula-poster-label"
              @change="handleArchivoPoster"
            />
          </div>
        </div>
        <p v-if="errors.poster" id="error-poster" class="error">{{ errors.poster }}</p>
      </div>
    </div>

    <div class="form-actions">
      <button type="submit" class="btn">
        {{ esEdicion ? 'Guardar cambios' : 'Agregar película' }}
      </button>
      <button type="button" class="btn btn--ghost" @click="handleCancel">Cancelar</button>
    </div>
  </form>
</template>

<style scoped>
.pelicula-form {
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.95rem;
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

.char-count {
  font-size: 0.72rem;
  color: var(--text-soft);
  font-variant-numeric: tabular-nums;
}

/* ---------- Selector interactivo de estrellas ---------- */

.star-picker {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;
  min-height: 2.65rem;
  padding: 0.35rem 0.6rem;
  border: 1px solid var(--border-strong);
  border-radius: 11px;
  background: rgba(6, 4, 5, 0.85);
}

.field--invalid .star-picker {
  border-color: var(--danger);
}

.star-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.15rem;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: #3a2629;
  cursor: pointer;
  transition:
    color var(--transition),
    transform var(--transition),
    filter var(--transition);
}

.star-btn:hover,
.star-btn--on {
  color: var(--accent-strong);
}

.star-btn:hover {
  transform: scale(1.12);
}

.star-btn:focus-visible {
  outline: 2px solid var(--accent-border);
  outline-offset: 1px;
}

.star-label {
  margin-left: 0.35rem;
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--text-soft);
}

.form-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  padding-top: 0.2rem;
}

.form-actions .btn[type='submit'] {
  flex: 1 1 auto;
}

.field-hint {
  font-size: 0.75rem;
  line-height: 1.45;
  color: var(--text-soft);
}

.required {
  color: var(--accent-strong);
}

.poster-uploader {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 0.9rem;
  padding: 0.8rem;
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-md);
  background: rgba(6, 4, 5, 0.75);
}

.poster-preview {
  flex: none;
  width: 108px;
  aspect-ratio: 2 / 3;
  overflow: hidden;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  background: var(--poster-fallback);
}

.poster-preview img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.poster-uploader-acciones {
  display: flex;
  flex: 1 1 200px;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.5rem;
  min-width: 0;
}

@media (max-width: 560px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
