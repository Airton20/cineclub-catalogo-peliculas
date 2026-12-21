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

const busqueda = ref('')
const generoFiltro = ref('')
const orden = ref('recientes')
const peliculaEnEdicion = ref(null)
const modalFormulario = ref(false)
const notificacion = ref(null)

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

const peliculasFiltradas = computed(() => {
  const termino = normalizarTexto(busqueda.value)

  const filtradas = peliculas.value.filter((pelicula) => {
    if (generoFiltro.value && pelicula.genero !== generoFiltro.value) return false
    if (!termino) return true

    return normalizarTexto(pelicula.titulo).includes(termino)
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

const mensajeVacio = computed(() =>
  peliculas.value.length === 0
    ? 'Tu cartelera está vacía. Pulsa «Agregar película» para estrenar la primera.'
    : 'No hay películas que coincidan con la búsqueda o el género seleccionado.',
)

function notificar(mensaje, tipo = 'success') {
  notificacion.value = { mensaje, tipo }
  clearTimeout(temporizadorNotificacion)
  temporizadorNotificacion = setTimeout(() => {
    notificacion.value = null
  }, 4000)
}

function handleGuardar(datos) {
  if (peliculaEnEdicion.value) {
    actualizarPelicula(peliculaEnEdicion.value.id, datos)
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

function handleEditar(pelicula) {
  peliculaEnEdicion.value = { ...pelicula }
  modalFormulario.value = true
}

function cerrarModal() {
  modalFormulario.value = false
  peliculaEnEdicion.value = null
}

function handleEliminar(pelicula) {
  const confirmado = window.confirm(
    `¿Eliminar «${pelicula.titulo}» del catálogo? Esta acción no se puede deshacer.`,
  )
  if (!confirmado) return

  eliminarPelicula(pelicula.id)
  if (peliculaEnEdicion.value && peliculaEnEdicion.value.id === pelicula.id) {
    peliculaEnEdicion.value = null
  }
  notificar(`«${pelicula.titulo}» se eliminó del catálogo.`, 'danger')
}

function limpiarFiltros() {
  busqueda.value = ''
  generoFiltro.value = ''
  orden.value = 'recientes'
}

function manejarEscape(event) {
  if (event.key === 'Escape' && modalFormulario.value) cerrarModal()
}

watch(modalFormulario, (abierto) => {
  document.body.style.overflow = abierto ? 'hidden' : ''
})

onMounted(() => window.addEventListener('keydown', manejarEscape))

onBeforeUnmount(() => {
  clearTimeout(temporizadorNotificacion)
  window.removeEventListener('keydown', manejarEscape)
  document.body.style.overflow = ''
})
</script>

<template>
  <div class="app-shell">
    <Encabezado
      :total-peliculas="peliculas.length"
      :total-generos="generos.length"
      :promedio-calificacion="promedioCalificacion"
    />

    <p
      v-if="notificacion"
      class="notification"
      :class="`notification--${notificacion.tipo}`"
      role="status"
      aria-live="polite"
    >
      {{ notificacion.mensaje }}
    </p>

    <main class="layout">
      <section class="card list-card" aria-labelledby="list-title">
        <div class="list-header">
          <div class="list-heading">
            <h2 id="list-title">
              Cartelera
              <span class="count">{{ peliculasFiltradas.length }}</span>
            </h2>
            <p class="card-hint">Explora tu colección y filtra por título o género.</p>
          </div>
          <button type="button" class="btn btn--nueva" @click="abrirAgregar">
            <span class="btn-mas" aria-hidden="true">＋</span>
            Agregar película
          </button>
        </div>

        <div class="filters">
          <div class="field">
            <label for="buscar">Buscar por título</label>
            <input id="buscar" v-model="busqueda" type="search" placeholder="Ej. Matrix" />
          </div>

          <div class="field">
            <label for="filtro-genero">Género</label>
            <select id="filtro-genero" v-model="generoFiltro">
              <option value="">Todos</option>
              <option v-for="genero in generos" :key="genero" :value="genero">
                {{ genero }}
              </option>
            </select>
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

        <ListaPeliculas
          :peliculas="peliculasFiltradas"
          :mensaje-vacio="mensajeVacio"
          @editar="handleEditar"
          @eliminar="handleEliminar"
        />
      </section>
    </main>

    <footer class="app-footer">
      <span aria-hidden="true">🎟️</span>
      CineClub · Tu cine en casa
    </footer>

    <ChatAsistente :catalogo="peliculas" />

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
              <span class="modal-icono" aria-hidden="true">{{ peliculaEnEdicion ? '✏️' : '🎬' }}</span>
              <div>
                <h2 id="form-title">{{ peliculaEnEdicion ? 'Editar película' : 'Nueva película' }}</h2>
                <p class="card-hint">
                  {{
                    peliculaEnEdicion
                      ? 'Modifica los datos y guarda los cambios.'
                      : 'Completa los campos para agregar una película a tu cartelera.'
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
              ✕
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
  </div>
</template>

<style scoped>
.app-shell {
  width: 100%;
  max-width: 1260px;
  margin: 0 auto;
  padding: 2.25rem 1.25rem 2.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.6rem;
}

.notification {
  padding: 0.8rem 1rem 0.8rem 1.1rem;
  border-radius: var(--radius-md);
  border: 1px solid transparent;
  border-left-width: 4px;
  font-size: 0.9rem;
  font-weight: 600;
  box-shadow: var(--shadow-soft);
}

.notification--success {
  color: var(--success);
  background: var(--success-bg);
  border-color: color-mix(in srgb, var(--success) 30%, transparent);
  border-left-color: var(--success);
}

.notification--danger {
  color: var(--danger);
  background: var(--danger-bg);
  border-color: color-mix(in srgb, var(--danger) 30%, transparent);
  border-left-color: var(--danger);
}

.layout {
  display: flex;
  flex-direction: column;
  gap: 1.4rem;
}

.card {
  display: flex;
  flex-direction: column;
  gap: 0.95rem;
  padding: 1.5rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-xl);
  background: var(--surface);
  box-shadow: var(--shadow);
}

.form-card {
  border-top: 3px solid var(--accent);
}

.list-card {
  position: relative;
  border-top: 3px solid var(--accent);
  overflow: hidden;
}

.list-card::after {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 3px;
  background: repeating-linear-gradient(
    90deg,
    var(--accent) 0 14px,
    transparent 14px 24px
  );
  opacity: 0.55;
  pointer-events: none;
}

.card-hint {
  font-size: 0.85rem;
  color: var(--text-soft);
}

.list-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.9rem;
}

.list-heading {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.list-heading h2 {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  font-size: 1.45rem;
}

.count {
  display: inline-block;
  padding: 0.1rem 0.6rem;
  border-radius: 999px;
  font-family: var(--font-body);
  font-size: 0.76rem;
  font-weight: 700;
  color: var(--accent-strong);
  background: var(--accent-bg);
  border: 1px solid var(--accent-border);
  vertical-align: middle;
}

.btn--nueva {
  padding: 0.7rem 1.2rem;
  border-radius: 999px;
  font-weight: 700;
  letter-spacing: 0.01em;
  box-shadow:
    0 12px 26px -14px var(--accent-strong),
    var(--shadow-soft);
}

.btn-mas {
  font-size: 1.05rem;
  line-height: 1;
  font-weight: 700;
}

.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.75rem;
  padding: 0.9rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface-alt);
}

.filters .field {
  flex: 1 1 190px;
}

.filters .field--orden {
  flex: 0 1 200px;
}

.filters .btn {
  margin-bottom: 1px;
}

.app-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  padding-top: 0.35rem;
  font-size: 0.8rem;
  letter-spacing: 0.04em;
  color: var(--text-soft);
}

/* ---------- Modal del formulario ---------- */

.modal-fondo {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgba(5, 3, 3, 0.72);
  backdrop-filter: blur(4px);
}

.modal-panel {
  width: min(580px, 100%);
  max-height: calc(100vh - 2rem);
  overflow-y: auto;
  padding: 1.5rem;
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-hover);
  scrollbar-color: var(--border-strong) transparent;
  scrollbar-width: thin;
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
  gap: 0.75rem;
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
  border-radius: 50%;
  background: var(--accent-bg);
  font-size: 1.3rem;
}

.modal-header h2 {
  font-size: 1.25rem;
}

.modal-cerrar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 2.2rem;
  height: 2.2rem;
  border: 1px solid var(--border);
  border-radius: 50%;
  background: var(--surface-alt);
  color: var(--text-h);
  font-size: 0.9rem;
  cursor: pointer;
  transition:
    background-color var(--transition),
    border-color var(--transition),
    color var(--transition);
}

.modal-cerrar:hover {
  border-color: var(--accent-border);
  background: var(--accent-bg);
  color: var(--accent-strong);
}

.modal-cerrar:focus-visible {
  outline: 3px solid var(--accent-border);
  outline-offset: 2px;
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 220ms ease;
}

.modal-enter-active .modal-panel,
.modal-leave-active .modal-panel {
  transition:
    transform 220ms ease,
    opacity 220ms ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from .modal-panel,
.modal-leave-to .modal-panel {
  transform: translateY(16px) scale(0.98);
  opacity: 0;
}

@media (max-width: 560px) {
  .app-shell {
    padding: 1.25rem 0.85rem 2rem;
    gap: 1.15rem;
  }

  .card {
    padding: 1.15rem;
    border-radius: var(--radius-lg);
  }

  .filters {
    padding: 0.75rem;
  }

  .filters .field--orden {
    flex: 1 1 190px;
  }

  .btn--nueva {
    width: 100%;
  }

  .modal-panel {
    padding: 1.1rem;
    border-radius: var(--radius-lg);
  }
}
</style>
