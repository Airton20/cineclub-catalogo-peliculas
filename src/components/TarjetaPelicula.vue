<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
  pelicula: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['editar', 'eliminar'])

const posterError = ref(false)

const mostrarPoster = computed(() => Boolean(props.pelicula.poster) && !posterError.value)

const iniciales = computed(() =>
  String(props.pelicula.titulo ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((palabra) => palabra[0])
    .join('')
    .toUpperCase(),
)

watch(
  () => props.pelicula.poster,
  () => {
    posterError.value = false
  },
)
</script>

<template>
  <article class="pelicula-card">
    <div class="poster">
      <img
        v-if="mostrarPoster"
        class="poster-img"
        :src="pelicula.poster"
        :alt="`Póster de ${pelicula.titulo}`"
        loading="lazy"
        @error="posterError = true"
      />
      <div v-else class="poster-placeholder" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <rect x="2" y="2" width="20" height="20" rx="2.5" />
          <path d="M7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 17h5M17 7h5" />
        </svg>
        <span class="poster-iniciales">{{ iniciales || 'Cine' }}</span>
      </div>
      <span class="genero-badge">{{ pelicula.genero }}</span>
    </div>

    <div class="pelicula-body">
      <div class="pelicula-head">
        <h3>{{ pelicula.titulo }}</h3>
        <p class="pelicula-meta">{{ pelicula.director }} · {{ pelicula.anio }}</p>
      </div>

      <p class="pelicula-rating" :aria-label="`Calificación: ${pelicula.calificacion} de 5`">
        <span class="stars" aria-hidden="true">
          <span
            v-for="numero in 5"
            :key="numero"
            class="star"
            :class="{ 'star--on': numero <= pelicula.calificacion }"
          >★</span>
        </span>
        <span class="rating-value">{{ pelicula.calificacion }}/5</span>
      </p>

      <p class="pelicula-sinopsis">{{ pelicula.sinopsis }}</p>

      <div class="pelicula-actions">
        <button type="button" class="btn btn--ghost btn--sm" @click="emit('editar', pelicula)">
          Editar
        </button>
        <button type="button" class="btn btn--danger btn--sm" @click="emit('eliminar', pelicula)">
          Eliminar
        </button>
      </div>
    </div>
  </article>
</template>

<style scoped>
.pelicula-card {
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
  box-shadow: var(--shadow-soft);
  transition:
    transform var(--transition),
    box-shadow var(--transition),
    border-color var(--transition);
}

.pelicula-card:focus-within {
  transform: translateY(-5px);
  border-color: var(--accent-border);
  box-shadow: var(--shadow-hover);
}

@media (hover: hover) {
  .pelicula-card:hover {
    transform: translateY(-5px);
    border-color: var(--accent-border);
    box-shadow: var(--shadow-hover);
  }

  .pelicula-card:hover .poster-img {
    transform: scale(1.06);
  }

  .pelicula-card:hover .poster-placeholder {
    transform: scale(1.03);
  }
}

.poster {
  position: relative;
  aspect-ratio: 2 / 3;
  overflow: hidden;
  background: var(--surface-alt);
}

.poster::after {
  content: '';
  position: absolute;
  inset: auto 0 0 0;
  height: 36%;
  background: linear-gradient(to top, rgba(15, 10, 8, 0.5), transparent);
  pointer-events: none;
}

.poster-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 420ms ease;
}

.poster-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.65rem;
  width: 100%;
  height: 100%;
  color: var(--accent);
  background: var(--poster-fallback);
  transition: transform 420ms ease;
}

.poster-placeholder svg {
  width: 40px;
  height: 40px;
  opacity: 0.75;
}

.poster-iniciales {
  font-family: var(--font-display);
  font-size: 1.6rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: var(--text-h);
}

.genero-badge {
  position: absolute;
  top: 0.7rem;
  left: 0.7rem;
  z-index: 1;
  max-width: calc(100% - 1.4rem);
  padding: 0.22rem 0.6rem;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--border) 70%, transparent);
  border-radius: 999px;
  background: var(--chip-bg);
  color: var(--text-h);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.03em;
  text-overflow: ellipsis;
  white-space: nowrap;
  backdrop-filter: blur(6px);
}

.pelicula-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.55rem;
  padding: 1rem 1.05rem 1.1rem;
}

.pelicula-head h3 {
  font-size: 1.06rem;
  line-height: 1.25;
}

.pelicula-meta {
  margin-top: 0.25rem;
  font-size: 0.78rem;
  color: var(--text-soft);
}

.pelicula-rating {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.82rem;
}

.stars {
  display: inline-flex;
  gap: 0.08rem;
  font-size: 0.95rem;
  line-height: 1;
}

.star {
  color: var(--border-strong);
}

.star--on {
  color: var(--gold);
  text-shadow: 0 0 10px var(--gold-bg);
}

.rating-value {
  font-weight: 700;
  color: var(--text-h);
  font-variant-numeric: tabular-nums;
}

.pelicula-sinopsis {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
  line-clamp: 4;
  overflow: hidden;
  font-size: 0.84rem;
  line-height: 1.55;
}

.pelicula-actions {
  display: flex;
  gap: 0.4rem;
  margin-top: auto;
  padding-top: 0.6rem;
  border-top: 1px dashed var(--border);
}

.pelicula-actions .btn {
  flex: 1 1 0;
}

@media (max-width: 560px) {
  .pelicula-body {
    gap: 0.45rem;
    padding: 0.8rem 0.75rem 0.9rem;
  }

  .pelicula-head h3 {
    font-size: 0.96rem;
  }

  .pelicula-sinopsis {
    -webkit-line-clamp: 3;
    line-clamp: 3;
    font-size: 0.8rem;
  }

  .pelicula-actions {
    gap: 0.25rem;
  }

  .pelicula-actions .btn {
    padding-inline: 0.4rem;
  }
}
</style>
