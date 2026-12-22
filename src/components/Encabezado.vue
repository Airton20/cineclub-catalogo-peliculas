<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
  totalPeliculas: {
    type: Number,
    default: 0,
  },
  totalGeneros: {
    type: Number,
    default: 0,
  },
  promedioCalificacion: {
    type: Number,
    default: null,
  },
  peliculaDestacada: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['ver-destacada', 'agregar'])

const posterError = ref(false)

watch(
  () => props.peliculaDestacada?.poster,
  () => {
    posterError.value = false
  },
)

const formatoPromedio = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

const promedioTexto = computed(() => {
  if (props.promedioCalificacion === null) return '—'
  return formatoPromedio.format(props.promedioCalificacion)
})

const mostrarPosterDestacada = computed(
  () => Boolean(props.peliculaDestacada?.poster) && !posterError.value,
)
</script>

<template>
  <header class="cinema-hero">
    <div class="marquee-bar" aria-hidden="true"></div>
    <div class="curtain-glow" aria-hidden="true"></div>
    <div class="hero-backdrop" aria-hidden="true">
      <img
        v-if="mostrarPosterDestacada"
        :src="peliculaDestacada.poster"
        alt=""
        class="hero-backdrop-img"
      />
    </div>

    <div class="hero-grid">
      <div class="hero-main">
        <div class="brand-row">
          <span class="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="2.5" />
              <path d="M7 4v16M17 4v16M2 9h5M2 15h5M17 9h5M17 15h5" />
            </svg>
          </span>
          <span class="eyebrow">Sala Privada · Cartelera Digital</span>
        </div>

        <div class="title-block">
          <h1>Cine<span class="title-accent">Club</span></h1>
          <p class="subtitle">
            Tu colección personal con alma de gran pantalla. Explora tu cartelera, califica cada
            función y recibe recomendaciones con IA local.
          </p>
        </div>

        <div class="hero-actions">
          <button type="button" class="btn btn--hero" @click="emit('agregar')">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Estrenar película
          </button>
          <button
            v-if="peliculaDestacada"
            type="button"
            class="btn btn--ghost"
            @click="emit('ver-destacada', peliculaDestacada)"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
              <path d="M8 5.5v13l10.5-6.5L8 5.5z" />
            </svg>
            Ver destacada
          </button>
        </div>

        <dl class="stats" aria-label="Resumen del catálogo">
          <div class="stat stat--accent">
            <dt>
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m10 9 5 3-5 3V9z" />
              </svg>
              Películas
            </dt>
            <dd>{{ totalPeliculas }}</dd>
          </div>
          <div class="stat">
            <dt>
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M4 6h16M4 12h10M4 18h14" />
              </svg>
              Géneros
            </dt>
            <dd>{{ totalGeneros }}</dd>
          </div>
          <div class="stat stat--rating">
            <dt>
              <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true">
                <path d="m12 2.5 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.5z" />
              </svg>
              Nota media
            </dt>
            <dd>{{ promedioTexto }}</dd>
          </div>
        </dl>
      </div>

      <button
        v-if="peliculaDestacada"
        type="button"
        class="spotlight-card"
        :aria-label="`Ver ficha de la película destacada: ${peliculaDestacada.titulo}`"
        @click="emit('ver-destacada', peliculaDestacada)"
      >
        <div class="spotlight-poster">
          <img
            v-if="mostrarPosterDestacada"
            :src="peliculaDestacada.poster"
            :alt="`Póster de ${peliculaDestacada.titulo}`"
            @error="posterError = true"
          />
          <div v-else class="spotlight-placeholder" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="2" y="3" width="20" height="18" rx="2" />
              <path d="M7 3v18M17 3v18" />
            </svg>
          </div>
          <span class="spotlight-chip">★ {{ peliculaDestacada.calificacion }}/5</span>
        </div>

        <div class="spotlight-info">
          <span class="spotlight-kicker">
            <span class="live-dot" aria-hidden="true"></span>
            Función destacada
          </span>
          <strong class="spotlight-title">{{ peliculaDestacada.titulo }}</strong>
          <span class="spotlight-meta">
            {{ peliculaDestacada.anio }} · {{ peliculaDestacada.genero }}
          </span>
          <span class="spotlight-director">{{ peliculaDestacada.director }}</span>
          <span class="spotlight-cta">
            Abrir ficha
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        </div>
      </button>
    </div>
  </header>
</template>

<style scoped>
.cinema-hero {
  position: relative;
  overflow: hidden;
  padding: 2.35rem 2.25rem 2.15rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xl);
  background: var(--hero-bg);
  box-shadow:
    var(--shadow),
    inset 0 1px 0 rgba(255, 255, 255, 0.06);
}

/* Luces de marquesina superior */
.marquee-bar {
  position: absolute;
  inset: 0 0 auto 0;
  height: 11px;
  z-index: 2;
  background-color: rgba(14, 4, 5, 0.9);
  border-bottom: 1px solid rgba(229, 9, 20, 0.35);
  background-image: radial-gradient(circle, rgba(255, 215, 215, 0.95) 0 1.8px, rgba(229, 9, 20, 0.55) 2.2px, transparent 3.2px);
  background-size: 22px 11px;
  background-position: center;
  animation: marquee-pulse 2.6s ease-in-out infinite alternate;
  pointer-events: none;
}

@keyframes marquee-pulse {
  from {
    opacity: 0.45;
  }
  to {
    opacity: 0.92;
  }
}

/* Franja lateral carmesí */
.cinema-hero::before {
  content: '';
  position: absolute;
  inset: 0 auto 0 0;
  width: 5px;
  z-index: 3;
  background: linear-gradient(180deg, var(--accent-strong) 0%, var(--accent) 55%, var(--accent-deep) 100%);
  box-shadow: 0 0 18px var(--accent-glow);
}

/* Resplandor ambiental de telón rojo */
.curtain-glow {
  position: absolute;
  top: -120px;
  right: -90px;
  width: 460px;
  height: 460px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(229, 9, 20, 0.24) 0%, rgba(150, 6, 14, 0.08) 45%, transparent 72%);
  pointer-events: none;
  z-index: 0;
}

/* Fondo difuminado del póster destacado */
.hero-backdrop {
  position: absolute;
  inset: 0 0 0 42%;
  z-index: 0;
  overflow: hidden;
  mask-image: linear-gradient(to left, rgba(0, 0, 0, 0.36), transparent 90%);
  -webkit-mask-image: linear-gradient(to left, rgba(0, 0, 0, 0.36), transparent 90%);
  pointer-events: none;
}

.hero-backdrop-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: blur(22px) saturate(1.15) brightness(0.42);
  transform: scale(1.12);
}

.hero-grid {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 2rem;
}

.hero-main {
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
  min-width: 0;
}

.brand-row {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  flex-wrap: wrap;
}

.brand-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.35rem;
  height: 2.35rem;
  border-radius: 11px;
  background: linear-gradient(135deg, var(--accent) 0%, var(--accent-deep) 100%);
  color: #fff;
  box-shadow: 0 8px 22px -8px rgba(229, 9, 20, 0.7);
}

.eyebrow {
  padding: 0.28rem 0.78rem;
  border: 1px solid var(--accent-border);
  border-radius: 999px;
  background: rgba(229, 9, 20, 0.12);
  color: var(--highlight-soft);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.title-block {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

h1 {
  text-shadow: 0 6px 28px rgba(0, 0, 0, 0.75);
}

.title-accent {
  color: var(--accent-strong);
  text-shadow: 0 0 26px rgba(229, 9, 20, 0.55);
}

.subtitle {
  max-width: 54ch;
  font-size: 0.96rem;
  line-height: 1.6;
  color: var(--text);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
  margin-top: 0.1rem;
}

.btn--hero {
  padding: 0.7rem 1.3rem;
  border-radius: 999px;
  font-weight: 700;
  letter-spacing: 0.015em;
}

/* ---------- KPIs estilo boleto ---------- */

.stats {
  display: flex;
  flex-wrap: wrap;
  gap: 0.7rem;
  margin: 0.2rem 0 0;
}

.stat {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  min-width: 112px;
  padding: 0.7rem 0.95rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  background: rgba(12, 8, 9, 0.78);
  backdrop-filter: blur(8px);
  transition:
    transform var(--transition),
    border-color var(--transition),
    box-shadow var(--transition);
}

.stat--accent {
  border-color: var(--accent-border);
  background: linear-gradient(155deg, rgba(229, 9, 20, 0.16), rgba(10, 6, 7, 0.88));
}

.stat--rating {
  border-color: var(--highlight-border);
  background: linear-gradient(155deg, rgba(255, 84, 94, 0.14), rgba(10, 6, 7, 0.88));
}

.stat:hover {
  transform: translateY(-2px);
  border-color: var(--accent);
  box-shadow: 0 12px 24px -16px rgba(229, 9, 20, 0.55);
}

.stat dt {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-soft);
}

.stat--accent dt svg,
.stat--rating dt svg {
  color: var(--highlight);
}

.stat dd {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.38rem;
  font-weight: 700;
  line-height: 1.1;
  color: var(--text-h);
  font-variant-numeric: tabular-nums;
}

.stat--accent dd {
  color: #fff;
}

.stat--rating dd {
  color: var(--highlight-soft);
}

/* ---------- Tarjeta destacada ---------- */

.spotlight-card {
  display: flex;
  align-items: center;
  gap: 1rem;
  width: 315px;
  padding: 0.78rem;
  border: 1px solid rgba(229, 9, 20, 0.36);
  border-radius: var(--radius-lg);
  background: rgba(12, 7, 8, 0.84);
  backdrop-filter: blur(12px);
  color: inherit;
  text-align: left;
  cursor: pointer;
  box-shadow: 0 18px 36px -18px rgba(0, 0, 0, 0.92);
  transition:
    transform var(--transition),
    border-color var(--transition),
    box-shadow var(--transition);
}

.spotlight-card:hover {
  transform: translateY(-4px);
  border-color: var(--accent-strong);
  box-shadow: var(--shadow-hover);
}

.spotlight-card:focus-visible {
  outline: 3px solid var(--accent-border);
  outline-offset: 2px;
}

.spotlight-poster {
  position: relative;
  flex: none;
  width: 96px;
  aspect-ratio: 2 / 3;
  overflow: hidden;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: var(--poster-fallback);
}

.spotlight-poster img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 350ms ease;
}

.spotlight-card:hover .spotlight-poster img {
  transform: scale(1.06);
}

.spotlight-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  color: var(--accent);
}

.spotlight-chip {
  position: absolute;
  left: 0.35rem;
  bottom: 0.35rem;
  padding: 0.14rem 0.42rem;
  border-radius: 6px;
  background: rgba(6, 4, 4, 0.86);
  border: 1px solid rgba(229, 9, 20, 0.45);
  color: #fff;
  font-size: 0.65rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.spotlight-info {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  min-width: 0;
}

.spotlight-kicker {
  display: inline-flex;
  align-items: center;
  gap: 0.38rem;
  font-size: 0.64rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--highlight-soft);
}

.live-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent-strong);
  box-shadow: 0 0 8px var(--accent-strong);
  animation: dot-blink 1.8s ease-in-out infinite;
}

@keyframes dot-blink {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.35;
  }
}

.spotlight-title {
  font-family: var(--font-display);
  font-size: 1.02rem;
  line-height: 1.22;
  color: var(--text-h);
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow: hidden;
}

.spotlight-meta {
  font-size: 0.74rem;
  font-weight: 600;
  color: var(--text);
}

.spotlight-director {
  font-size: 0.72rem;
  color: var(--text-soft);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.spotlight-cta {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  margin-top: 0.25rem;
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--accent-strong);
}

@media (max-width: 920px) {
  .hero-grid {
    grid-template-columns: 1fr;
  }

  .spotlight-card {
    width: 100%;
    max-width: 420px;
  }
}

@media (max-width: 560px) {
  .cinema-hero {
    padding: 1.8rem 1.15rem 1.35rem 1.35rem;
    border-radius: var(--radius-lg);
  }

  .hero-actions .btn {
    flex: 1 1 auto;
  }

  .stats {
    width: 100%;
  }

  .stat {
    flex: 1 1 0;
    min-width: 0;
    padding: 0.6rem 0.65rem;
  }

  .stat dd {
    font-size: 1.16rem;
  }

  .spotlight-poster {
    width: 82px;
  }
}
</style>
