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
})

const emit = defineEmits(['editar', 'eliminar'])
</script>

<template>
  <div v-if="peliculas.length === 0" class="estado-vacio">
    <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="2" y="3" width="20" height="18" rx="2.5" />
      <path d="M7 3v18M17 3v18M2 9h5M2 15h5M17 9h5M17 15h5" />
    </svg>
    <p>{{ mensajeVacio }}</p>
  </div>

  <div v-else class="peliculas-grid">
    <TarjetaPelicula
      v-for="pelicula in peliculas"
      :key="pelicula.id"
      :pelicula="pelicula"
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
  gap: 0.7rem;
  padding: 3rem 1.25rem;
  border: 1.5px dashed var(--accent-border);
  border-radius: var(--radius-lg);
  background:
    radial-gradient(360px 160px at 50% 0%, var(--gold-bg), transparent 70%),
    linear-gradient(135deg, var(--surface-alt), var(--accent-bg));
  color: var(--text);
  font-size: 0.92rem;
  text-align: center;
}

.estado-vacio svg {
  color: var(--accent);
  opacity: 0.8;
}

.peliculas-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(205px, 1fr));
  gap: 1.05rem;
  align-items: stretch;
}

@media (max-width: 560px) {
  .estado-vacio {
    padding: 2rem 1rem;
  }

  .peliculas-grid {
    grid-template-columns: repeat(auto-fill, minmax(145px, 1fr));
    gap: 0.75rem;
  }
}
</style>
