<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
  pelicula: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['ver', 'editar', 'eliminar'])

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
    <button
      type="button"
      class="poster-btn"
      :aria-label="`Ver ficha de ${pelicula.titulo}`"
      @click="emit('ver', pelicula)"
    >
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
        <span class="anio-badge">{{ pelicula.anio }}</span>

        <div class="poster-overlay" aria-hidden="true">
          <span class="overlay-pill">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
              <path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            Ver ficha
          </span>
        </div>
      </div>
    </button>

    <div class="pelicula-body">
      <div class="pelicula-head">
        <h3>
          <button type="button" class="titulo-btn" @click="emit('ver', pelicula)">
            {{ pelicula.titulo }}
          </button>
        </h3>
        <p class="pelicula-meta">{{ pelicula.director }}</p>
      </div>

      <div class="pelicula-rating" :aria-label="`Calificación: ${pelicula.calificacion} de 5`">
        <span class="stars" aria-hidden="true">
          <svg
            v-for="numero in 5"
            :key="numero"
            viewBox="0 0 24 24"
            width="15"
            height="15"
            class="star"
            :class="{ 'star--on': numero <= pelicula.calificacion }"
            fill="currentColor"
          >
            <path d="m12 2.4 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.2l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.4z" />
          </svg>
        </span>
        <span class="rating-value">{{ pelicula.calificacion }}/5</span>
      </div>

      <p class="pelicula-sinopsis">{{ pelicula.sinopsis }}</p>

      <div class="pelicula-actions">
        <button
          type="button"
          class="btn btn--ghost btn--sm"
          :aria-label="`Editar ${pelicula.titulo}`"
          @click="emit('editar', pelicula)"
        >
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
          </svg>
          Editar
        </button>
        <button
          type="button"
          class="btn btn--danger btn--sm"
          :aria-label="`Eliminar ${pelicula.titulo}`"
          @click="emit('eliminar', pelicula)"
        >
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
          </svg>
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
  background: linear-gradient(180deg, var(--surface-elevated) 0%, var(--surface) 100%);
  box-shadow: var(--shadow-soft);
  transition:
    transform var(--transition),
    box-shadow var(--transition),
    border-color var(--transition);
}

.pelicula-card::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 2px;
  z-index: 3;
  background: linear-gradient(90deg, transparent, var(--accent), transparent);
  opacity: 0;
  transition: opacity var(--transition);
}

.pelicula-card:focus-within {
  transform: translateY(-5px);
  border-color: var(--accent-border);
  box-shadow: var(--shadow-hover);
}

.pelicula-card:focus-within::before {
  opacity: 1;
}

@media (hover: hover) {
  .pelicula-card:hover {
    transform: translateY(-6px);
    border-color: var(--accent-border);
    box-shadow: var(--shadow-hover);
  }

  .pelicula-card:hover::before {
    opacity: 1;
  }

  .pelicula-card:hover .poster-img {
    transform: scale(1.06);
  }

  .pelicula-card:hover .poster-placeholder {
    transform: scale(1.03);
  }

  .pelicula-card:hover .poster-overlay {
    opacity: 1;
  }

  .pelicula-card:hover .overlay-pill {
    transform: translateY(0);
  }
}

.poster-btn {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  text-align: left;
}

.poster-btn:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: -3px;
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
  height: 44%;
  background: linear-gradient(to top, rgba(8, 4, 5, 0.92) 0%, rgba(8, 4, 5, 0.28) 55%, transparent 100%);
  pointer-events: none;
}

.poster-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 460ms cubic-bezier(0.22, 1, 0.36, 1);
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
  transition: transform 460ms ease;
}

.poster-placeholder svg {
  width: 40px;
  height: 40px;
  opacity: 0.8;
}

.poster-iniciales {
  font-family: var(--font-display);
  font-size: 1.7rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: var(--text-h);
}

.genero-badge {
  position: absolute;
  top: 0.68rem;
  left: 0.68rem;
  z-index: 2;
  max-width: calc(100% - 4.4rem);
  padding: 0.22rem 0.6rem;
  overflow: hidden;
  border: 1px solid rgba(229, 9, 20, 0.42);
  border-radius: 999px;
  background: var(--chip-bg);
  color: #fff;
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  text-overflow: ellipsis;
  white-space: nowrap;
  backdrop-filter: blur(8px);
}

.anio-badge {
  position: absolute;
  top: 0.68rem;
  right: 0.68rem;
  z-index: 2;
  padding: 0.22rem 0.5rem;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 7px;
  background: rgba(8, 5, 6, 0.82);
  color: var(--text-h);
  font-size: 0.68rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  backdrop-filter: blur(8px);
}

.poster-overlay {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding-bottom: 1.1rem;
  background: linear-gradient(to top, rgba(16, 2, 4, 0.72), transparent 60%);
  opacity: 0;
  transition: opacity var(--transition);
  pointer-events: none;
}

.overlay-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.36rem;
  padding: 0.42rem 0.85rem;
  border: 1px solid rgba(255, 140, 146, 0.55);
  border-radius: 999px;
  background: rgba(229, 9, 20, 0.92);
  color: #fff;
  font-size: 0.76rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  box-shadow: 0 8px 20px -8px rgba(0, 0, 0, 0.8);
  transform: translateY(8px);
  transition: transform var(--transition);
}

.pelicula-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.52rem;
  padding: 0.95rem 1rem 1rem;
}

.pelicula-head h3 {
  font-size: 1.02rem;
  line-height: 1.24;
}

.titulo-btn {
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: color var(--transition);
}

.titulo-btn:hover {
  color: var(--highlight-soft);
}

.titulo-btn:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: 4px;
}

.pelicula-meta {
  margin-top: 0.2rem;
  font-size: 0.77rem;
  color: var(--text-soft);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pelicula-rating {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.8rem;
}

.stars {
  display: inline-flex;
  gap: 0.1rem;
  line-height: 1;
}

.star {
  color: #362427;
}

.star--on {
  color: var(--accent-strong);
  filter: drop-shadow(0 0 5px rgba(229, 9, 20, 0.5));
}

.rating-value {
  font-weight: 700;
  color: var(--text-h);
  font-variant-numeric: tabular-nums;
}

.pelicula-sinopsis {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  overflow: hidden;
  font-size: 0.82rem;
  line-height: 1.52;
  color: var(--text);
}

.pelicula-actions {
  display: flex;
  gap: 0.4rem;
  margin-top: auto;
  padding-top: 0.65rem;
  border-top: 1px dashed var(--border-strong);
}

.pelicula-actions .btn {
  flex: 1 1 0;
}

@media (max-width: 560px) {
  .pelicula-body {
    gap: 0.42rem;
    padding: 0.75rem 0.7rem 0.82rem;
  }

  .pelicula-head h3 {
    font-size: 0.92rem;
  }

  .pelicula-sinopsis {
    -webkit-line-clamp: 2;
    line-clamp: 2;
    font-size: 0.78rem;
  }

  .pelicula-actions {
    gap: 0.25rem;
  }

  .pelicula-actions .btn {
    padding-inline: 0.35rem;
    font-size: 0.73rem;
  }
}
</style>
