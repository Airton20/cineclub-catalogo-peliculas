<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import ChatAsistente from './components/ChatAsistente.vue'
import Encabezado from './components/Encabezado.vue'
import FormularioPelicula from './components/FormularioPelicula.vue'
import ListaPeliculas from './components/ListaPeliculas.vue'
import {
  agregarPelicula,
  actualizarPelicula,
  eliminarPelicula,
  peliculas,
} from './composables/usePeliculas'
import { useBloqueoScroll } from './composables/useBloqueoScroll'

const busqueda = ref('')
const generoFiltro = ref('')
const orden = ref('recientes')
const peliculaEnEdicion = ref(null)
const peliculaEnDetalle = ref(null)
const posterDetalleError = ref(false)
const peliculaAEliminar = ref(null)
const modalFormulario = ref(false)
const modalDestacada = ref(false)
const peliculaDestacadaId = ref('')
const notificacion = ref(null)

const CLAVE_DESTACADA = 'catalogo-peliculas:destacada'

function cargarDestacadaId() {
  try {
    return localStorage.getItem(CLAVE_DESTACADA) || ''
  } catch {
    return ''
  }
}

peliculaDestacadaId.value = cargarDestacadaId()

watch(peliculaDestacadaId, (id) => {
  try {
    if (id) localStorage.setItem(CLAVE_DESTACADA, id)
    else localStorage.removeItem(CLAVE_DESTACADA)
  } catch (error) {
    console.warn('No se pudo guardar la película destacada.', error)
  }
})

watch(peliculas, (lista) => {
  if (peliculaDestacadaId.value && !lista.some((p) => p.id === peliculaDestacadaId.value)) {
    peliculaDestacadaId.value = ''
  }
})

watch(
  () => peliculaEnDetalle.value?.poster,
  () => {
    posterDetalleError.value = false
  },
)

let temporizadorNotificacion = null

function normalizarTexto(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

const generos = computed(() =>
  [...new Set(peliculas.value.map((pelicula) => pelicula.genero).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'es'),
  ),
)

const peliculaDestacada = computed(() => {
  if (peliculas.value.length === 0) return null

  const elegida = peliculas.value.find((pelicula) => pelicula.id === peliculaDestacadaId.value)
  if (elegida) return elegida

  return [...peliculas.value].sort(
    (a, b) => b.calificacion - a.calificacion || b.anio - a.anio,
  )[0]
})

const peliculasFiltradas = computed(() => {
  const termino = normalizarTexto(busqueda.value)

  const filtradas = peliculas.value.filter((pelicula) => {
    if (generoFiltro.value && pelicula.genero !== generoFiltro.value) return false
    if (!termino) return true

    return (
      normalizarTexto(pelicula.titulo).includes(termino) ||
      normalizarTexto(pelicula.director).includes(termino)
    )
  })

  return [...filtradas].sort((a, b) => {
    if (orden.value === 'titulo') return a.titulo.localeCompare(b.titulo, 'es')
    if (orden.value === 'calificacion') {
      return b.calificacion - a.calificacion || a.titulo.localeCompare(b.titulo, 'es')
    }
    return b.anio - a.anio || a.titulo.localeCompare(b.titulo, 'es')
  })
})

const promedioCalificacion = computed(() => {
  if (peliculas.value.length === 0) return null
  const suma = peliculas.value.reduce((total, pelicula) => total + pelicula.calificacion, 0)
  return suma / peliculas.value.length
})

const hayFiltros = computed(() => Boolean(busqueda.value.trim() || generoFiltro.value))

const algunModalAbierto = computed(
  () =>
    modalFormulario.value ||
    modalDestacada.value ||
    Boolean(peliculaEnDetalle.value) ||
    Boolean(peliculaAEliminar.value),
)

const mensajeVacio = computed(() =>
  peliculas.value.length === 0
    ? 'Tu cartelera está vacía. Pulsa «Agregar película» para estrenar la primera.'
    : 'No hay películas que coincidan con tu búsqueda o el género seleccionado.',
)

function notificar(mensaje, tipo = 'success') {
  notificacion.value = { mensaje, tipo }
  clearTimeout(temporizadorNotificacion)
  temporizadorNotificacion = setTimeout(() => {
    notificacion.value = null
  }, 4000)
}

function cerrarNotificacion() {
  clearTimeout(temporizadorNotificacion)
  notificacion.value = null
}

function handleGuardar(datos) {
  if (peliculaEnEdicion.value) {
    const idEditado = peliculaEnEdicion.value.id
    const actualizada = actualizarPelicula(idEditado, datos)
    if (peliculaEnDetalle.value?.id === idEditado && actualizada) {
      peliculaEnDetalle.value = actualizada
    }
    notificar(`«${datos.titulo}» se actualizó correctamente.`)
  } else {
    agregarPelicula(datos)
    notificar(`«${datos.titulo}» se agregó al catálogo.`)
  }

  peliculaEnEdicion.value = null
  modalFormulario.value = false
}

function abrirAgregar() {
  peliculaEnEdicion.value = null
  modalFormulario.value = true
}

function abrirDetalle(pelicula) {
  peliculaEnDetalle.value = pelicula
}

function cerrarDetalle() {
  peliculaEnDetalle.value = null
}

function handleEditar(pelicula) {
  peliculaEnDetalle.value = null
  peliculaEnEdicion.value = { ...pelicula }
  modalFormulario.value = true
}

function cerrarModal() {
  modalFormulario.value = false
  peliculaEnEdicion.value = null
}

function abrirSelectorDestacada() {
  if (peliculas.value.length === 0) return
  modalDestacada.value = true
}

function cerrarSelectorDestacada() {
  modalDestacada.value = false
}

function elegirDestacada(pelicula) {
  peliculaDestacadaId.value = pelicula.id
  modalDestacada.value = false
  notificar(`«${pelicula.titulo}» es ahora la función destacada.`)
}

function solicitarEliminar(pelicula) {
  peliculaAEliminar.value = pelicula
}

function cancelarEliminar() {
  peliculaAEliminar.value = null
}

function confirmarEliminar() {
  const pelicula = peliculaAEliminar.value
  if (!pelicula) return

  eliminarPelicula(pelicula.id)
  if (peliculaEnEdicion.value?.id === pelicula.id) {
    peliculaEnEdicion.value = null
  }
  if (peliculaEnDetalle.value?.id === pelicula.id) {
    peliculaEnDetalle.value = null
  }
  peliculaAEliminar.value = null
  notificar(`«${pelicula.titulo}» se eliminó del catálogo.`, 'danger')
}

function seleccionarGenero(genero) {
  generoFiltro.value = generoFiltro.value === genero ? '' : genero
}

function limpiarFiltros() {
  busqueda.value = ''
  generoFiltro.value = ''
  orden.value = 'recientes'
}

function manejarEscape(event) {
  if (event.key !== 'Escape') return
  if (peliculaAEliminar.value) {
    cancelarEliminar()
  } else if (modalFormulario.value) {
    cerrarModal()
  } else if (modalDestacada.value) {
    cerrarSelectorDestacada()
  } else if (peliculaEnDetalle.value) {
    cerrarDetalle()
  }
}

useBloqueoScroll(algunModalAbierto)

onMounted(() => window.addEventListener('keydown', manejarEscape))

onBeforeUnmount(() => {
  clearTimeout(temporizadorNotificacion)
  window.removeEventListener('keydown', manejarEscape)
})
</script>

<template>
  <div class="app-shell">
    <Encabezado
      :total-peliculas="peliculas.length"
      :total-generos="generos.length"
      :promedio-calificacion="promedioCalificacion"
      :pelicula-destacada="peliculaDestacada"
      @elegir-destacada="abrirSelectorDestacada"
      @ver-destacada="abrirDetalle"
    />

    <main class="layout">
      <section class="card list-card" aria-labelledby="list-title">
        <div class="film-strip" aria-hidden="true"></div>

        <div class="list-header">
          <div class="list-heading">
            <h2 id="list-title">
              Cartelera
              <span class="count">{{ peliculasFiltradas.length }}</span>
            </h2>
            <p class="card-hint">
              Haz clic en cualquier póster para ver su sinopsis completa o filtra por género.
            </p>
          </div>
          <button type="button" class="btn btn--nueva" @click="abrirAgregar">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Agregar película
          </button>
        </div>

        <div class="toolbar">
          <div class="filters">
            <div class="field field--buscar">
              <label for="buscar">Buscar título o director</label>
              <div class="input-icon">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                <input
                  id="buscar"
                  v-model="busqueda"
                  type="search"
                  placeholder="Ej. Matrix, Christopher Nolan…"
                />
              </div>
            </div>

            <div class="field field--orden">
              <label for="orden">Ordenar por</label>
              <select id="orden" v-model="orden">
                <option value="recientes">Más recientes</option>
                <option value="calificacion">Mejor calificadas</option>
                <option value="titulo">Título (A–Z)</option>
              </select>
            </div>

            <button v-if="hayFiltros" type="button" class="btn btn--ghost" @click="limpiarFiltros">
              Limpiar
            </button>
          </div>

          <div v-if="generos.length" class="genre-pills" role="group" aria-label="Filtrar por género">
            <button
              type="button"
              class="pill"
              :class="{ 'pill--activa': !generoFiltro }"
              :aria-pressed="!generoFiltro"
              @click="generoFiltro = ''"
            >
              Todos
            </button>
            <button
              v-for="genero in generos"
              :key="genero"
              type="button"
              class="pill"
              :class="{ 'pill--activa': generoFiltro === genero }"
              :aria-pressed="generoFiltro === genero"
              @click="seleccionarGenero(genero)"
            >
              {{ genero }}
            </button>
          </div>
        </div>

        <ListaPeliculas
          :peliculas="peliculasFiltradas"
          :mensaje-vacio="mensajeVacio"
          :hay-filtros="hayFiltros"
          @ver="abrirDetalle"
          @editar="handleEditar"
          @eliminar="solicitarEliminar"
          @limpiar-filtros="limpiarFiltros"
          @agregar="abrirAgregar"
        />
      </section>
    </main>

    <footer class="app-footer">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M9 5v14M2 9.5a2.5 2.5 0 0 1 0 5M22 9.5a2.5 2.5 0 0 0 0 5" />
      </svg>
      <span>CineClub · Tu sala de cine en casa</span>
    </footer>

    <ChatAsistente :catalogo="peliculas" />

    <!-- Notificación flotante -->
    <Transition name="toast">
      <div
        v-if="notificacion"
        class="toast"
        :class="`toast--${notificacion.tipo}`"
        role="status"
        aria-live="polite"
      >
        <span class="toast-dot" aria-hidden="true"></span>
        <span>{{ notificacion.mensaje }}</span>
        <button type="button" class="toast-close" aria-label="Cerrar notificación" @click="cerrarNotificacion">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
    </Transition>

    <!-- Modal para elegir película destacada -->
    <Transition name="modal">
      <div v-if="modalDestacada" class="modal-fondo" @click.self="cerrarSelectorDestacada">
        <section
          class="card destacada-panel modal-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="destacada-title"
        >
          <header class="modal-header">
            <div class="modal-identidad">
              <span class="modal-icono" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                  <path d="m12 2.4 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.2l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.4z" />
                </svg>
              </span>
              <div>
                <h2 id="destacada-title">Poner en destacada</h2>
                <p class="card-hint">Elige una película de tu cartelera para mostrarla en el encabezado.</p>
              </div>
            </div>
            <button
              type="button"
              class="modal-cerrar"
              aria-label="Cerrar selector de destacada"
              @click="cerrarSelectorDestacada"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </header>

          <div class="destacada-grid" role="list">
            <button
              v-for="pelicula in peliculas"
              :key="pelicula.id"
              type="button"
              class="destacada-opcion"
              :class="{ 'destacada-opcion--activa': peliculaDestacada?.id === pelicula.id }"
              :aria-label="`Destacar ${pelicula.titulo}`"
              @click="elegirDestacada(pelicula)"
            >
              <span class="destacada-poster">
                <img
                  v-if="pelicula.poster"
                  :src="pelicula.poster"
                  alt=""
                  loading="lazy"
                />
                <svg v-else viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                  <rect x="2" y="3" width="20" height="18" rx="2" />
                  <path d="M7 3v18M17 3v18" />
                </svg>
              </span>
              <span class="destacada-info">
                <strong>{{ pelicula.titulo }}</strong>
                <span>{{ pelicula.anio }} · {{ pelicula.genero }}</span>
                <span>★ {{ pelicula.calificacion }}/5</span>
              </span>
              <span v-if="peliculaDestacada?.id === pelicula.id" class="destacada-actual">
                Destacada
              </span>
            </button>
          </div>
        </section>
      </div>
    </Transition>

    <!-- Modal de detalle de película -->
    <Transition name="modal">
      <div v-if="peliculaEnDetalle" class="modal-fondo" @click.self="cerrarDetalle">
        <article
          class="card detail-panel modal-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-title"
        >
          <button
            type="button"
            class="modal-cerrar detail-close"
            aria-label="Cerrar ficha"
            @click="cerrarDetalle"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>

          <div class="detail-grid">
            <div class="detail-poster">
              <img
                v-if="peliculaEnDetalle.poster && !posterDetalleError"
                :src="peliculaEnDetalle.poster"
                :alt="`Póster de ${peliculaEnDetalle.titulo}`"
                @error="posterDetalleError = true"
              />
              <div v-else class="detail-poster-fallback" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.5">
                  <rect x="2" y="3" width="20" height="18" rx="2" />
                  <path d="M7 3v18M17 3v18" />
                </svg>
              </div>
            </div>

            <div class="detail-info">
              <div class="detail-badges">
                <span class="detail-chip">{{ peliculaEnDetalle.genero }}</span>
                <span class="detail-chip detail-chip--muted">{{ peliculaEnDetalle.anio }}</span>
              </div>

              <h2 id="detail-title" class="detail-title">{{ peliculaEnDetalle.titulo }}</h2>
              <p class="detail-director">Dirigida por <strong>{{ peliculaEnDetalle.director }}</strong></p>

              <div class="detail-rating" :aria-label="`Calificación: ${peliculaEnDetalle.calificacion} de 5`">
                <span class="detail-stars" aria-hidden="true">
                  <svg
                    v-for="numero in 5"
                    :key="numero"
                    viewBox="0 0 24 24"
                    width="18"
                    height="18"
                    class="star"
                    :class="{ 'star--on': numero <= peliculaEnDetalle.calificacion }"
                    fill="currentColor"
                  >
                    <path d="m12 2.4 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.2l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.4z" />
                  </svg>
                </span>
                <span class="detail-score">{{ peliculaEnDetalle.calificacion }} / 5</span>
              </div>

              <div class="detail-sinopsis-box">
                <span class="detail-label">Sinopsis</span>
                <p class="detail-sinopsis">{{ peliculaEnDetalle.sinopsis }}</p>
              </div>

              <div class="detail-actions">
                <button type="button" class="btn" @click="handleEditar(peliculaEnDetalle)">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
                  </svg>
                  Editar película
                </button>
                <button
                  type="button"
                  class="btn btn--danger"
                  @click="solicitarEliminar(peliculaEnDetalle)"
                >
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
                  </svg>
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        </article>
      </div>
    </Transition>

    <!-- Modal del formulario -->
    <Transition name="modal">
      <div v-if="modalFormulario" class="modal-fondo" @click.self="cerrarModal">
        <section
          class="card form-card modal-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="form-title"
        >
          <header class="modal-header">
            <div class="modal-identidad">
              <span class="modal-icono" aria-hidden="true">
                <svg v-if="peliculaEnEdicion" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
                </svg>
                <svg v-else viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="M7 4v16M17 4v16M2 12h20" />
                </svg>
              </span>
              <div>
                <h2 id="form-title">{{ peliculaEnEdicion ? 'Editar película' : 'Nueva película' }}</h2>
                <p class="card-hint">
                  {{
                    peliculaEnEdicion
                      ? 'Modifica los datos y guarda los cambios.'
                      : 'Completa los campos para agregar un estreno a tu cartelera.'
                  }}
                </p>
              </div>
            </div>
            <button
              type="button"
              class="modal-cerrar"
              aria-label="Cerrar formulario"
              @click="cerrarModal"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </header>

          <FormularioPelicula
            :pelicula="peliculaEnEdicion"
            @guardar="handleGuardar"
            @cancelar="cerrarModal"
          />
        </section>
      </div>
    </Transition>

    <!-- Modal de confirmación para eliminar -->
    <Transition name="modal">
      <div v-if="peliculaAEliminar" class="modal-fondo modal-fondo--top" @click.self="cancelarEliminar">
        <section
          class="card confirm-panel modal-panel"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-title"
          aria-describedby="confirm-desc"
        >
          <span class="confirm-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />
            </svg>
          </span>
          <h2 id="confirm-title">¿Eliminar de cartelera?</h2>
          <p id="confirm-desc" class="card-hint">
            Se eliminará <strong>«{{ peliculaAEliminar.titulo }}»</strong> permanentemente de tu catálogo. Esta acción no se puede deshacer.
          </p>
          <div class="confirm-actions">
            <button type="button" class="btn btn--ghost" @click="cancelarEliminar">
              Cancelar
            </button>
            <button type="button" class="btn" @click="confirmarEliminar">
              Sí, eliminar
            </button>
          </div>
        </section>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.app-shell {
  width: 100%;
  max-width: 1280px;
  margin: 0 auto;
  padding: 2rem 1.25rem 2.75rem;
  display: flex;
  flex-direction: column;
  gap: 1.65rem;
}

.layout {
  display: flex;
  flex-direction: column;
  gap: 1.4rem;
}

.card {
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
  padding: 1.65rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xl);
  background: linear-gradient(180deg, rgba(20, 14, 15, 0.94) 0%, rgba(12, 8, 9, 0.97) 100%);
  box-shadow: var(--shadow);
}

.form-card {
  border-top: 3px solid var(--accent);
}

.list-card {
  position: relative;
  overflow: hidden;
}

/* Perforación superior estilo cinta de cine */
.film-strip {
  position: absolute;
  inset: 0 0 auto 0;
  height: 12px;
  background-color: rgba(229, 9, 20, 0.14);
  border-bottom: 1px solid rgba(229, 9, 20, 0.3);
  background-image: repeating-linear-gradient(
    90deg,
    transparent 0 10px,
    rgba(6, 4, 4, 0.9) 10px 20px,
    transparent 20px 30px
  );
  background-size: 30px 6px;
  background-repeat: repeat-x;
  background-position: center;
  pointer-events: none;
}

.card-hint {
  font-size: 0.87rem;
  color: var(--text-soft);
}

.list-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-top: 0.45rem;
}

.list-heading {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.list-heading h2 {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 1.55rem;
}

.count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.8rem;
  padding: 0.12rem 0.58rem;
  border-radius: 999px;
  font-family: var(--font-body);
  font-size: 0.74rem;
  font-weight: 700;
  color: #fff;
  background: var(--accent-bg-strong);
  border: 1px solid var(--accent-border);
  font-variant-numeric: tabular-nums;
}

.btn--nueva {
  padding: 0.72rem 1.25rem;
  border-radius: 999px;
  font-weight: 700;
}

/* ---------- Barra de búsqueda y géneros ---------- */

.toolbar {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  padding: 1rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: rgba(8, 5, 6, 0.72);
}

.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.8rem;
}

.field--buscar {
  flex: 1 1 260px;
}

.field--orden {
  flex: 0 1 215px;
}

.input-icon {
  position: relative;
}

.input-icon svg {
  position: absolute;
  left: 0.78rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--highlight);
  opacity: 0.8;
  pointer-events: none;
}

.input-icon input {
  padding-left: 2.35rem;
}

.genre-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.pill {
  padding: 0.36rem 0.82rem;
  border: 1px solid var(--border-strong);
  border-radius: 999px;
  background: rgba(20, 14, 15, 0.85);
  color: var(--text);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color var(--transition),
    border-color var(--transition),
    color var(--transition),
    transform var(--transition),
    box-shadow var(--transition);
}

.pill:hover {
  border-color: var(--accent-border);
  color: #fff;
  transform: translateY(-1px);
}

.pill--activa {
  border-color: var(--accent);
  background: var(--accent);
  color: #fff;
  box-shadow: 0 6px 18px -8px rgba(229, 9, 20, 0.8);
}

.pill:focus-visible {
  outline: 2px solid var(--accent-border);
  outline-offset: 2px;
}

/* ---------- Pie de página ---------- */

.app-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding-top: 0.5rem;
  font-size: 0.78rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-soft);
}

.app-footer svg {
  color: var(--accent-strong);
}

/* ---------- Notificación flotante ---------- */

.toast {
  position: fixed;
  left: 1.25rem;
  bottom: 1.25rem;
  z-index: 95;
  display: inline-flex;
  align-items: center;
  gap: 0.65rem;
  max-width: min(440px, calc(100vw - 2.5rem));
  padding: 0.78rem 0.85rem 0.78rem 1rem;
  border: 1px solid var(--border-strong);
  border-radius: 14px;
  background: rgba(14, 9, 10, 0.98);
  color: var(--text-h);
  font-size: 0.86rem;
  font-weight: 600;
  box-shadow: 0 12px 26px -16px rgba(0, 0, 0, 0.9);
}

.toast-dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.toast--success {
  border-color: rgba(69, 196, 140, 0.42);
}

.toast--success .toast-dot {
  background: var(--success);
  box-shadow: 0 0 10px var(--success);
}

.toast--danger {
  border-color: rgba(255, 69, 82, 0.48);
}

.toast--danger .toast-dot {
  background: var(--danger);
  box-shadow: 0 0 10px var(--danger);
}

.toast-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.2rem;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--text-soft);
  cursor: pointer;
}

.toast-close:hover {
  color: #fff;
}

.toast-enter-active,
.toast-leave-active {
  transition:
    transform 240ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 200ms ease;
}

.toast-enter-from,
.toast-leave-to {
  transform: translateY(16px);
  opacity: 0;
}

/* ---------- Modales ---------- */

.modal-fondo {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgba(2, 1, 2, 0.86);
}

.modal-fondo--top {
  z-index: 90;
}

.modal-panel {
  position: relative;
  width: min(600px, 100%);
  max-height: calc(100vh - 2rem);
  overflow-y: auto;
  padding: 1.55rem;
  border-radius: var(--radius-xl);
  box-shadow: 0 24px 50px -22px rgba(0, 0, 0, 0.95), 0 0 0 1px rgba(229, 9, 20, 0.22);
}

.modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
}

.modal-identidad {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  min-width: 0;
}

.modal-icono {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 2.7rem;
  height: 2.7rem;
  border: 1px solid var(--accent-border);
  border-radius: 12px;
  background: var(--accent-bg);
  color: var(--accent-strong);
}

.modal-header h2 {
  font-size: 1.28rem;
}

.modal-cerrar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 2.25rem;
  height: 2.25rem;
  border: 1px solid var(--border-strong);
  border-radius: 50%;
  background: rgba(20, 14, 15, 0.9);
  color: var(--text-h);
  cursor: pointer;
  transition:
    background-color var(--transition),
    border-color var(--transition),
    color var(--transition);
}

.modal-cerrar:hover {
  border-color: var(--accent);
  background: var(--accent-bg);
  color: #fff;
}

.modal-cerrar:focus-visible {
  outline: 3px solid var(--accent-border);
  outline-offset: 2px;
}

/* ---------- Modal de destacada ---------- */

.destacada-panel {
  width: min(680px, 100%);
  border-top: 3px solid var(--accent);
}

.destacada-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 0.65rem;
  max-height: min(430px, calc(100vh - 15rem));
  overflow-y: auto;
  padding-right: 0.15rem;
}

.destacada-opcion {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.55rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  background: var(--surface-elevated);
  color: var(--text-h);
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--transition),
    background-color var(--transition);
}

.destacada-opcion:hover {
  border-color: var(--accent-border);
  background: var(--accent-bg);
}

.destacada-opcion:focus-visible {
  outline: 3px solid var(--accent-border);
  outline-offset: 2px;
}

.destacada-opcion--activa {
  border-color: var(--accent);
  background: var(--accent-bg);
}

.destacada-poster {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 52px;
  aspect-ratio: 2 / 3;
  overflow: hidden;
  border-radius: var(--radius-sm);
  background: var(--poster-fallback);
  color: var(--accent);
}

.destacada-poster img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.destacada-info {
  display: flex;
  flex-direction: column;
  gap: 0.12rem;
  min-width: 0;
  font-size: 0.72rem;
  color: var(--text-soft);
}

.destacada-info strong {
  font-size: 0.86rem;
  line-height: 1.25;
  color: var(--text-h);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.destacada-actual {
  position: absolute;
  top: 0.35rem;
  right: 0.35rem;
  padding: 0.1rem 0.4rem;
  border: 1px solid var(--accent-border);
  border-radius: 999px;
  background: rgba(8, 5, 6, 0.9);
  color: var(--highlight-soft);
  font-size: 0.58rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

/* ---------- Modal de detalle ---------- */

.detail-panel {
  width: min(760px, 100%);
  padding: 1.65rem;
  border-top: 3px solid var(--accent);
}

.detail-close {
  position: absolute;
  top: 1rem;
  right: 1rem;
  z-index: 2;
}

.detail-grid {
  display: grid;
  grid-template-columns: 235px minmax(0, 1fr);
  gap: 1.5rem;
  align-items: start;
}

.detail-poster {
  overflow: hidden;
  aspect-ratio: 2 / 3;
  border-radius: var(--radius-lg);
  border: 1px solid var(--border-strong);
  background: var(--poster-fallback);
  box-shadow: 0 12px 24px -16px rgba(0, 0, 0, 0.9);
}

.detail-poster img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.detail-poster-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  color: var(--accent);
}

.detail-info {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  padding-right: 2rem;
}

.detail-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.detail-chip {
  padding: 0.24rem 0.68rem;
  border-radius: 999px;
  border: 1px solid var(--accent-border);
  background: var(--accent-bg);
  color: var(--highlight-soft);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.detail-chip--muted {
  border-color: var(--border-strong);
  background: rgba(255, 255, 255, 0.04);
  color: var(--text-h);
}

.detail-title {
  font-size: clamp(1.5rem, 3vw, 2.05rem);
  line-height: 1.15;
}

.detail-director {
  font-size: 0.9rem;
  color: var(--text-soft);
}

.detail-director strong {
  color: var(--text-h);
  font-weight: 600;
}

.detail-rating {
  display: flex;
  align-items: center;
  gap: 0.55rem;
}

.detail-stars {
  display: inline-flex;
  gap: 0.12rem;
}

.star {
  color: #362427;
}

.star--on {
  color: var(--accent-strong);
}

.detail-score {
  font-weight: 700;
  color: var(--text-h);
  font-variant-numeric: tabular-nums;
}

.detail-sinopsis-box {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.95rem 1rem;
  border: 1px solid var(--border);
  border-left: 3px solid var(--accent);
  border-radius: var(--radius-md);
  background: rgba(6, 4, 5, 0.7);
}

.detail-label {
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--highlight-soft);
}

.detail-sinopsis {
  font-size: 0.92rem;
  line-height: 1.65;
  color: var(--text);
}

.detail-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin-top: 0.3rem;
}

/* ---------- Modal de confirmación ---------- */

.confirm-panel {
  width: min(420px, 100%);
  align-items: center;
  text-align: center;
  gap: 0.85rem;
  border-top: 3px solid var(--accent);
}

.confirm-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 3.4rem;
  height: 3.4rem;
  border-radius: 50%;
  border: 1px solid rgba(255, 69, 82, 0.45);
  background: var(--danger-bg);
  color: var(--danger);
}

.confirm-panel strong {
  color: var(--text-h);
}

.confirm-actions {
  display: flex;
  justify-content: center;
  gap: 0.65rem;
  width: 100%;
  margin-top: 0.25rem;
}

.confirm-actions .btn {
  flex: 1 1 0;
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 220ms ease;
}

.modal-enter-active .modal-panel,
.modal-leave-active .modal-panel {
  transition:
    transform 220ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 220ms ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from .modal-panel,
.modal-leave-to .modal-panel {
  transform: translateY(16px) scale(0.97);
  opacity: 0;
}

@media (max-width: 680px) {
  .detail-grid {
    grid-template-columns: 1fr;
  }

  .destacada-grid {
    grid-template-columns: 1fr;
  }

  .detail-poster {
    max-width: 210px;
    margin: 0 auto;
  }

  .detail-info {
    padding-right: 0;
  }
}

@media (max-width: 560px) {
  .app-shell {
    padding: 1.15rem 0.85rem 2.2rem;
    gap: 1.2rem;
  }

  .card {
    padding: 1.15rem;
    border-radius: var(--radius-lg);
  }

  .toolbar {
    padding: 0.8rem;
  }

  .field--orden {
    flex: 1 1 190px;
  }

  .btn--nueva {
    width: 100%;
  }

  .modal-panel {
    padding: 1.15rem;
    border-radius: var(--radius-lg);
  }

  .toast {
    left: 0.85rem;
    right: 0.85rem;
    bottom: 4.8rem;
    max-width: none;
  }
}
</style>
