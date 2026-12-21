<script setup>
import { nextTick, ref, watch } from 'vue'
import { preguntarAsistente } from '../services/ollama'

const props = defineProps({
  catalogo: {
    type: Array,
    default: () => [],
  },
})

const mensajeBienvenida = {
  rol: 'assistant',
  contenido:
    '¡Hola! Soy tu asistente de cine. Pregúntame qué ver según tu catálogo o pídeme recomendaciones por género, ánimo o director.',
  local: true,
}

const mensajes = ref([{ ...mensajeBienvenida, id: 'bienvenida' }])
const entrada = ref('')
const cargando = ref(false)
const error = ref('')
const listaMensajes = ref(null)
let contadorIds = 0

function crearId(prefijo) {
  contadorIds += 1
  return `${prefijo}-${Date.now()}-${contadorIds}`
}

async function desplazarAlFinal() {
  await nextTick()
  const contenedor = listaMensajes.value
  if (contenedor) contenedor.scrollTop = contenedor.scrollHeight
}

watch(mensajes, desplazarAlFinal, { deep: true })

async function enviar() {
  const texto = entrada.value.trim()
  if (!texto || cargando.value) return

  const historial = mensajes.value
    .filter((mensaje) => !mensaje.local)
    .map((mensaje) => ({
      role: mensaje.rol === 'user' ? 'user' : 'assistant',
      content: mensaje.contenido,
    }))

  mensajes.value.push({
    id: crearId('usuario'),
    rol: 'user',
    contenido: texto,
  })
  entrada.value = ''
  error.value = ''
  cargando.value = true

  try {
    const respuesta = await preguntarAsistente({
      historial: [...historial, { role: 'user', content: texto }],
      catalogo: props.catalogo,
    })
    mensajes.value.push({
      id: crearId('asistente'),
      rol: 'assistant',
      contenido: respuesta,
    })
  } catch (fallo) {
    error.value = fallo?.message || 'No se pudo obtener respuesta del asistente.'
  } finally {
    cargando.value = false
  }
}

function limpiarChat() {
  if (cargando.value) return
  mensajes.value = [{ ...mensajeBienvenida, id: crearId('bienvenida') }]
  entrada.value = ''
  error.value = ''
}

function manejarTecla(event) {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    enviar()
  }
}
</script>

<template>
  <section class="card chat-card" aria-labelledby="chat-title">
    <div class="chat-header">
      <div class="chat-heading">
        <h2 id="chat-title">
          Asistente de cine
          <span class="chat-badge">IA local · Ollama</span>
        </h2>
        <p class="card-hint">
          Recomendaciones basadas en tu catálogo ({{ catalogo.length }}
          {{ catalogo.length === 1 ? 'película' : 'películas' }}). Todo se procesa localmente con
          Ollama.
        </p>
      </div>
      <button
        type="button"
        class="btn btn--ghost btn--sm"
        :disabled="cargando || (mensajes.length <= 1 && !error)"
        @click="limpiarChat"
      >
        Limpiar chat
      </button>
    </div>

    <div
      ref="listaMensajes"
      class="chat-mensajes"
      role="log"
      aria-live="polite"
      aria-label="Historial de la conversación"
    >
      <div
        v-for="mensaje in mensajes"
        :key="mensaje.id"
        class="chat-mensaje"
        :class="`chat-mensaje--${mensaje.rol}`"
      >
        <span class="chat-autor">{{ mensaje.rol === 'user' ? 'Tú' : 'Asistente' }}</span>
        <p class="chat-texto">{{ mensaje.contenido }}</p>
      </div>

      <div v-if="cargando" class="chat-mensaje chat-mensaje--assistant chat-pensando" role="status">
        <span class="chat-autor">Asistente</span>
        <p class="chat-texto">
          <span class="chat-puntos" aria-hidden="true"><span></span><span></span><span></span></span>
          Pensando...
        </p>
      </div>
    </div>

    <p v-if="error" class="chat-error" role="alert">
      {{ error }}
    </p>

    <form class="chat-form" @submit.prevent="enviar">
      <label class="sr-only" for="chat-entrada">Escribe tu mensaje</label>
      <textarea
        id="chat-entrada"
        v-model="entrada"
        class="chat-input"
        rows="2"
        placeholder="Ej. Recomiéndame algo de ciencia ficción de mi catálogo…"
        :disabled="cargando"
        @keydown="manejarTecla"
      ></textarea>
      <button type="submit" class="btn" :disabled="cargando || !entrada.trim()">
        {{ cargando ? 'Pensando...' : 'Enviar' }}
      </button>
    </form>
  </section>
</template>

<style scoped>
.chat-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.95rem;
  padding: 1.5rem;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--radius-xl);
  background: var(--surface);
  box-shadow: var(--shadow);
}

.chat-card::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 3px;
  background: linear-gradient(90deg, var(--accent), var(--gold));
}

.chat-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
}

.chat-heading {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.chat-heading h2 {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.55rem;
}

.chat-badge {
  padding: 0.14rem 0.58rem;
  border: 1px solid var(--gold-border);
  border-radius: 999px;
  background: var(--gold-bg);
  color: var(--gold-strong);
  font-family: var(--font-body);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.03em;
}

.card-hint {
  font-size: 0.85rem;
  color: var(--text-soft);
}

.chat-mensajes {
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
  min-height: 220px;
  max-height: 380px;
  padding: 1rem;
  overflow-y: auto;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background:
    radial-gradient(520px 200px at 100% 0%, var(--gold-bg), transparent 70%),
    var(--surface-alt);
  scrollbar-color: var(--border-strong) transparent;
  scrollbar-width: thin;
}

.chat-mensajes::-webkit-scrollbar {
  width: 8px;
}

.chat-mensajes::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: var(--border-strong);
}

.chat-mensaje {
  display: flex;
  flex-direction: column;
  gap: 0.18rem;
  align-self: flex-start;
  max-width: min(86%, 720px);
  padding: 0.65rem 0.9rem 0.7rem;
  border: 1px solid var(--border);
  border-radius: 16px;
  border-bottom-left-radius: 5px;
  background: var(--surface);
  box-shadow: var(--shadow-soft);
  animation: chat-aparecer 220ms ease both;
}

.chat-mensaje--user {
  align-self: flex-end;
  border-color: var(--accent-border);
  border-bottom-left-radius: 16px;
  border-bottom-right-radius: 5px;
  background: linear-gradient(135deg, var(--accent-bg), color-mix(in srgb, var(--gold-bg) 55%, var(--surface)));
}

.chat-autor {
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--gold-strong);
}

.chat-mensaje--user .chat-autor {
  color: var(--accent);
}

.chat-texto {
  font-size: 0.9rem;
  line-height: 1.55;
  color: var(--text-h);
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.chat-pensando {
  border-style: dashed;
  box-shadow: none;
}

.chat-pensando .chat-texto {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  color: var(--text-soft);
}

.chat-puntos {
  display: inline-flex;
  gap: 0.2rem;
}

.chat-puntos span {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--accent);
  animation: chat-pulso 1.2s infinite ease-in-out;
}

.chat-puntos span:nth-child(2) {
  animation-delay: 0.15s;
}

.chat-puntos span:nth-child(3) {
  animation-delay: 0.3s;
}

@keyframes chat-aparecer {
  from {
    opacity: 0;
    transform: translateY(5px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes chat-pulso {
  0%,
  80%,
  100% {
    opacity: 0.3;
    transform: scale(0.8);
  }
  40% {
    opacity: 1;
    transform: scale(1);
  }
}

.chat-error {
  padding: 0.7rem 0.9rem;
  border: 1px solid color-mix(in srgb, var(--danger) 30%, transparent);
  border-left: 4px solid var(--danger);
  border-radius: var(--radius-md);
  background: var(--danger-bg);
  color: var(--danger);
  font-size: 0.85rem;
  font-weight: 600;
  line-height: 1.45;
}

.chat-form {
  display: flex;
  align-items: stretch;
  gap: 0.6rem;
}

.chat-input {
  flex: 1;
  min-height: 3.15rem;
  padding: 0.65rem 0.8rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--surface);
  color: var(--text-h);
  line-height: 1.45;
  resize: vertical;
  transition:
    border-color var(--transition),
    box-shadow var(--transition);
}

.chat-input::placeholder {
  color: var(--text-soft);
  opacity: 0.85;
}

.chat-input:hover:not(:disabled) {
  border-color: var(--accent-border);
}

.chat-input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-bg);
}

.chat-input:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.chat-form .btn {
  padding-inline: 1.4rem;
}

@media (max-width: 560px) {
  .chat-card {
    padding: 1.15rem;
    border-radius: var(--radius-lg);
  }

  .chat-mensajes {
    min-height: 190px;
    padding: 0.75rem;
  }

  .chat-mensaje {
    max-width: 94%;
  }

  .chat-form {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
