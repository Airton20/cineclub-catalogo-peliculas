<script setup>
import TarjetaPelicula from './TarjetaPelicula.vue'

defineProps({
  peliculas: {
    type: Array,
    required: true,
  },
  mensajeVacio: {
    type: String,
    default: 'No hay películas para mostrar.',
  },
  hayFiltros: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['ver', 'editar', 'eliminar', 'limpiar-filtros', 'agregar'])
</script>

<template>
  <div v-if="peliculas.length === 0" class="estado-vacio">
    <span class="vacio-icono" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
        <rect x="2" y="3" width="20" height="18" rx="2.5" />
        <path d="M7 3v18M17 3v18M2 9h5M2 15h5M17 9h5M17 15h5" />
      </svg>
    </span>
    <p class="vacio-titulo">{{ hayFiltros ? 'Sin coincidencias en cartelera' : 'Cartelera vacía' }}</p>
    <p class="vacio-texto">{{ mensajeVacio }}</p>
    <button
      v-if="hayFiltros"
      type="button"
      class="btn btn--ghost btn--sm"
      @click="emit('limpiar-filtros')"
    >
      Limpiar filtros
    </button>
    <button
      v-else
      type="button"
      class="btn btn--sm"
      @click="emit('agregar')"
    >
      Agregar primera película
    </button>
  </div>

  <div v-else class="peliculas-grid">
    <TarjetaPelicula
      v-for="pelicula in peliculas"
      :key="pelicula.id"
      :pelicula="pelicula"
      @ver="emit('ver', $event)"
      @editar="emit('editar', $event)"
      @eliminar="emit('eliminar', $event)"
    />
  </div>
</template>

<style scoped>
.estado-vacio {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.65rem;
  padding: 3.4rem 1.4rem;
  border: 1px dashed var(--accent-border);
  border-radius: var(--radius-lg);
  background:
    radial-gradient(400px 180px at 50% 0%, rgba(229, 9, 20, 0.16), transparent 72%),
    linear-gradient(160deg, rgba(18, 12, 13, 0.9), rgba(9, 6, 7, 0.95));
  text-align: center;
}

.vacio-icono {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 4.2rem;
  height: 4.2rem;
  border-radius: 50%;
  border: 1px solid var(--accent-border);
  background: var(--accent-bg);
  color: var(--accent-strong);
  box-shadow: 0 0 28px -8px var(--accent-glow);
}

.vacio-titulo {
  font-family: var(--font-display);
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--text-h);
}

.vacio-texto {
  max-width: 44ch;
  font-size: 0.9rem;
  color: var(--text-soft);
}

.estado-vacio .btn {
  margin-top: 0.35rem;
}

.peliculas-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(226px, 1fr));
  gap: 1.2rem;
  align-items: stretch;
}

@media (max-width: 560px) {
  .estado-vacio {
    padding: 2.25rem 1rem;
  }

  .peliculas-grid {
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 0.8rem;
  }
}
</style>
