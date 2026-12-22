<script setup>
import { computed, reactive, ref, watch } from 'vue'
import postersDisponibles from 'virtual:posters'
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
const generandoSinopsis = ref(false)
const errorIa = ref('')
const hoverEstrella = ref(0)

let solicitudIa = 0

const esEdicion = computed(() => Boolean(props.pelicula))

const calificacionActiva = computed(() => hoverEstrella.value || Number(form.calificacion) || 0)

const etiquetaCalificacionActual = computed(
  () => etiquetasCalificacion[calificacionActiva.value] || 'Selecciona de 1 a 5 estrellas',
)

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
  return (
    /^data:image\/[a-z0-9.+-]+;base64,/i.test(texto) ||
    /^\/posters\/[^?#]+$/i.test(texto) ||
    /^https?:\/\//i.test(texto)
  )
}

function nombrePoster(ruta) {
  const archivo = ruta.split('/').pop() ?? ruta
  const sinExtension = archivo.replace(/\.[^.]+$/, '')
  const texto = decodeURIComponent(sinExtension).replace(/[-_]+/g, ' ').trim()
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

function seleccionarPoster(ruta) {
  form.poster = ruta
  delete errors.poster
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
    errorIa.value = ''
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
          class="star-picker"
          role="radiogroup"
          aria-labelledby="pelicula-calificacion-label"
          @mouseleave="hoverEstrella = 0"
        >
          <button
            v-for="valor in 5"
            :key="valor"
            type="button"
            role="radio"
            class="star-btn"
            :class="{ 'star-btn--on': valor <= calificacionActiva }"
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
          <div class="field-head-right">
            <span class="char-count" aria-live="polite">{{ form.sinopsis.length }} / 1000</span>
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
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                stroke-width="1.9"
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
        <div class="field-head">
          <label id="pelicula-poster-label">Póster (opcional)</label>
          <button
            v-if="form.poster"
            type="button"
            class="btn btn--ghost btn--sm"
            @click="quitarPoster"
          >
            Quitar póster
          </button>
        </div>
        <div
          v-if="postersDisponibles.length"
          class="poster-galeria"
          role="group"
          aria-labelledby="pelicula-poster-label"
        >
          <button
            v-for="poster in postersDisponibles"
            :key="poster"
            type="button"
            class="poster-opcion"
            :class="{ 'poster-opcion--activa': form.poster === poster }"
            :aria-pressed="form.poster === poster"
            @click="seleccionarPoster(poster)"
          >
            <span class="poster-thumb">
              <img :src="poster" alt="" loading="lazy" />
              <span v-if="form.poster === poster" class="poster-check" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                  <path d="m5 12 5 5L20 7" />
                </svg>
              </span>
            </span>
            <span class="poster-opcion-nombre">{{ nombrePoster(poster) }}</span>
          </button>
        </div>
        <p v-else class="ia-hint">
          No hay pósters en la carpeta <code>public/posters</code>.
        </p>
        <p class="ia-hint">
          Imágenes compartidas de <code>public/posters</code>: visibles desde cualquier equipo en la red.
        </p>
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

.field-head-right {
  display: flex;
  align-items: center;
  gap: 0.6rem;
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
  filter: drop-shadow(0 0 6px rgba(229, 9, 20, 0.55));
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

.btn-ia {
  color: var(--highlight-soft);
  border-color: var(--accent-border);
  background-color: var(--accent-bg);
  background-image: none;
}

.btn-ia:hover:not(:disabled) {
  background-color: var(--accent);
  border-color: var(--accent);
  color: #fff;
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

.error--ia {
  padding: 0.55rem 0.7rem;
  border-radius: var(--radius-sm);
  border-left: 3px solid var(--danger);
  background: var(--danger-bg);
}

.ia-hint {
  font-size: 0.75rem;
  line-height: 1.45;
  color: var(--text-soft);
}

.ia-hint code {
  padding: 0.08rem 0.34rem;
  border-radius: 5px;
  background: var(--accent-bg);
  color: var(--highlight-soft);
  font-size: 0.71rem;
}

.required {
  color: var(--accent-strong);
}

.poster-galeria {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
  gap: 0.65rem;
  max-height: 280px;
  padding: 0.65rem;
  overflow-y: auto;
  border: 1px dashed var(--border-strong);
  border-radius: var(--radius-md);
  background: rgba(6, 4, 5, 0.75);
}

.poster-opcion {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.32rem;
  border: 2px solid transparent;
  border-radius: var(--radius-sm);
  background: var(--surface-elevated);
  color: var(--text-soft);
  font-size: 0.68rem;
  font-weight: 600;
  line-height: 1.2;
  cursor: pointer;
  transition:
    border-color var(--transition),
    transform var(--transition),
    background-color var(--transition),
    box-shadow var(--transition);
}

.poster-thumb {
  position: relative;
  display: block;
  overflow: hidden;
  border-radius: 6px;
}

.poster-opcion img {
  display: block;
  width: 100%;
  aspect-ratio: 2 / 3;
  object-fit: cover;
}

.poster-check {
  position: absolute;
  top: 0.3rem;
  right: 0.3rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.35rem;
  height: 1.35rem;
  border-radius: 50%;
  background: var(--accent);
  color: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.65);
}

.poster-opcion-nombre {
  overflow: hidden;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.poster-opcion:hover {
  border-color: var(--accent-border);
  transform: translateY(-2px);
}

.poster-opcion:focus-visible {
  outline: 3px solid var(--accent-border);
  outline-offset: 2px;
}

.poster-opcion--activa {
  border-color: var(--accent);
  background: var(--accent-bg);
  color: var(--text-h);
  box-shadow: 0 0 18px -6px var(--accent-glow);
}

@media (max-width: 560px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
