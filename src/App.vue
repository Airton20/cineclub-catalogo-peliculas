<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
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
const peliculaEnEdicion = ref(null)
const notificacion = ref(null)
const seccionFormulario = ref(null)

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

  return peliculas.value.filter((pelicula) => {
    if (generoFiltro.value && pelicula.genero !== generoFiltro.value) return false
    if (!termino) return true

    return normalizarTexto(pelicula.titulo).includes(termino)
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
    ? 'Tu catálogo está vacío. Agrega tu primera película con el formulario.'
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
    peliculaEnEdicion.value = null
    return
  }

  agregarPelicula(datos)
  notificar(`«${datos.titulo}» se agregó al catálogo.`)
}

function handleEditar(pelicula) {
  peliculaEnEdicion.value = { ...pelicula }
  seccionFormulario.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function handleCancelar() {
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
}

onBeforeUnmount(() => {
  clearTimeout(temporizadorNotificacion)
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
      <section ref="seccionFormulario" class="card form-card" aria-labelledby="form-title">
        <h2 id="form-title">{{ peliculaEnEdicion ? 'Editar película' : 'Nueva película' }}</h2>
        <p class="card-hint">
          {{
            peliculaEnEdicion
              ? 'Modifica los datos y guarda los cambios.'
              : 'Completa los campos para agregar una película al catálogo.'
          }}
        </p>
        <FormularioPelicula
          :pelicula="peliculaEnEdicion"
          @guardar="handleGuardar"
          @cancelar="handleCancelar"
        />
      </section>

      <section class="card list-card" aria-labelledby="list-title">
        <div class="list-header">
          <h2 id="list-title">
            Catálogo
            <span class="count">{{ peliculasFiltradas.length }}</span>
          </h2>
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

    <ChatAsistente :catalogo="peliculas" />
  </div>
</template>

<style scoped>
.app-shell {
  width: 100%;
  max-width: 1260px;
  margin: 0 auto;
  padding: 2.25rem 1.25rem 3.75rem;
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
  display: grid;
  grid-template-columns: minmax(300px, 370px) minmax(0, 1fr);
  gap: 1.4rem;
  align-items: start;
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
  scroll-margin-top: 1.25rem;
}

.list-card {
  border-top: 3px solid var(--gold);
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
  gap: 0.75rem;
}

.count {
  display: inline-block;
  padding: 0.1rem 0.58rem;
  border-radius: 999px;
  font-family: var(--font-body);
  font-size: 0.76rem;
  font-weight: 700;
  color: var(--accent);
  background: var(--accent-bg);
  border: 1px solid var(--accent-border);
  vertical-align: middle;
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

.filters .btn {
  margin-bottom: 1px;
}

@media (max-width: 980px) {
  .layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 560px) {
  .app-shell {
    padding: 1.25rem 0.85rem 2.25rem;
    gap: 1.15rem;
  }

  .card {
    padding: 1.15rem;
    border-radius: var(--radius-lg);
  }

  .filters {
    padding: 0.75rem;
  }
}
</style>
