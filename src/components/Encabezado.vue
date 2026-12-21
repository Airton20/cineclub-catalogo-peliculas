<script setup>
import { computed } from 'vue'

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
})

const formatoPromedio = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

const promedioTexto = computed(() => {
  if (props.promedioCalificacion === null) return '—'
  return `★ ${formatoPromedio.format(props.promedioCalificacion)}`
})
</script>

<template>
  <header class="app-header">
    <div class="marquee-luces" aria-hidden="true"></div>
    <div class="app-heading">
      <p class="eyebrow">🎬 Catálogo de cine</p>
      <h1>CineClub</h1>
      <p class="subtitle">
        Organiza tus películas favoritas, califícalas y descubre nuevas recomendaciones con tu
        asistente de IA local.
      </p>
    </div>

    <dl class="stats" aria-label="Resumen del catálogo">
      <div>
        <dt>Películas</dt>
        <dd>{{ totalPeliculas }}</dd>
      </div>
      <div>
        <dt>Géneros</dt>
        <dd>{{ totalGeneros }}</dd>
      </div>
      <div>
        <dt>Nota media</dt>
        <dd>{{ promedioTexto }}</dd>
      </div>
    </dl>
  </header>
</template>

<style scoped>
.app-header {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1.75rem;
  padding: 2.2rem 2rem 2rem 2.15rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-xl);
  background: var(--hero-bg);
  box-shadow: var(--shadow-soft);
}

.marquee-luces {
  position: absolute;
  inset: 0 0 auto 0;
  height: 12px;
  background-image: radial-gradient(circle, rgba(255, 214, 153, 0.9) 0 2px, transparent 2.8px);
  background-size: 24px 12px;
  background-position: center;
  opacity: 0.65;
  animation: marquee-brillo 2.8s ease-in-out infinite alternate;
  pointer-events: none;
}

@keyframes marquee-brillo {
  from {
    opacity: 0.35;
  }
  to {
    opacity: 0.85;
  }
}

.app-heading h1 {
  text-shadow: 0 2px 18px rgba(217, 4, 41, 0.35);
}

.app-header::before {
  content: '';
  position: absolute;
  inset: 0 auto 0 0;
  width: 6px;
  background: linear-gradient(to bottom, var(--accent), var(--gold));
}

.app-header::after {
  content: '';
  position: absolute;
  right: -90px;
  bottom: -150px;
  width: 330px;
  height: 330px;
  border-radius: 50%;
  background: radial-gradient(circle, var(--gold-bg) 0%, transparent 68%);
  pointer-events: none;
}

.app-heading {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  max-width: 580px;
}

.eyebrow {
  align-self: flex-start;
  padding: 0.25rem 0.7rem;
  border-radius: 999px;
  border: 1px solid var(--accent-border);
  font-family: var(--font-body);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--accent);
  background: var(--accent-bg);
}

.subtitle {
  font-size: 0.96rem;
  max-width: 56ch;
  color: var(--text);
}

.stats {
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 0.7rem;
  margin: 0;
}

.stats div {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  min-width: 96px;
  padding: 0.75rem 1rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--surface);
  box-shadow: var(--shadow-soft);
  transition:
    transform var(--transition),
    box-shadow var(--transition),
    border-color var(--transition);
}

.stats div:nth-child(1) {
  border-color: var(--accent-border);
  background: linear-gradient(160deg, var(--surface), var(--accent-bg));
}

.stats div:nth-child(3) {
  border-color: var(--gold-border);
  background: linear-gradient(160deg, var(--surface), var(--gold-bg));
}

.stats div:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow);
}

.stats dt {
  font-size: 0.67rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--text-soft);
}

.stats dd {
  margin: 0;
  font-size: 1.12rem;
  font-weight: 700;
  color: var(--text-h);
  font-variant-numeric: tabular-nums;
}

.stats div:nth-child(1) dd {
  color: var(--accent);
}

.stats div:nth-child(3) dd {
  color: var(--gold-strong);
}

@media (max-width: 560px) {
  .app-header {
    padding: 1.4rem 1.25rem 1.4rem 1.4rem;
    border-radius: var(--radius-lg);
  }

  .stats {
    width: 100%;
  }

  .stats div {
    flex: 1 1 0;
    min-width: 0;
    padding: 0.65rem 0.75rem;
  }
}
</style>
