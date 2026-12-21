<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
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
const abierto = ref(false)
const listaMensajes = ref(null)
const campoEntrada = ref(null)
const botonFlotante = ref(null)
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

watch(abierto, (valor) => {
  document.body.style.overflow = valor ? 'hidden' : ''
})

function abrirChat() {
  abierto.value = true
  nextTick(() => {
    campoEntrada.value?.focus()
    desplazarAlFinal()
  })
}

function cerrarChat() {
  abierto.value = false
  nextTick(() => botonFlotante.value?.focus())
}

function manejarEscape(event) {
  if (event.key === 'Escape' && abierto.value) cerrarChat()
}

onMounted(() => window.addEventListener('keydown', manejarEscape))

onBeforeUnmount(() => {
  window.removeEventListener('keydown', manejarEscape)
  document.body.style.overflow = ''
})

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
  <div class="chat-widget">
    <Transition name="chat-fondo">
      <div
        v-if="abierto"
        class="chat-fondo"
        aria-hidden="true"
        @click="cerrarChat"
      ></div>
    </Transition>

    <Transition name="chat-panel">
      <aside
        v-if="abierto"
        id="chat-panel"
        class="chat-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="chat-title"
      >
        <header class="chat-header">
          <div class="chat-identidad">
            <span class="chat-avatar" aria-hidden="true">🎬</span>
            <div class="chat-heading">
              <h2 id="chat-title">Asistente de cine</h2>
              <span class="chat-badge">IA local · Ollama</span>
            </div>
          </div>
          <button
            type="button"
            class="chat-cerrar"
            aria-label="Cerrar chat"
            @click="cerrarChat"
          >
            ✕
          </button>
        </header>

        <div class="chat-toolbar">
          <p class="card-hint">
            {{ catalogo.length }}
            {{ catalogo.length === 1 ? 'película' : 'películas' }} en tu catálogo
          </p>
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
            ref="campoEntrada"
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
      </aside>
    </Transition>

    <button
      v-show="!abierto"
      ref="botonFlotante"
      type="button"
      class="chat-fab"
      aria-controls="chat-panel"
      :aria-expanded="abierto"
      aria-label="Abrir asistente de cine"
      @click="abrirChat"
    >
      <span class="chat-fab-icono" aria-hidden="true">💬</span>
      <span class="chat-fab-texto">Asistente de cine</span>
    </button>
  </div>
</template>

<style scoped>
.chat-widget {
  position: fixed;
  right: 1.25rem;
  bottom: 1.25rem;
  z-index: 50;
}

/* ---------- Botón flotante ---------- */

.chat-fab {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.82rem 1.2rem;
  border: 1px solid transparent;
  border-radius: 999px;
  background-color: var(--accent);
  background-image: linear-gradient(135deg, rgba(255, 255, 255, 0.18), transparent 60%);
  color: var(--accent-contrast);
  font-weight: 700;
  line-height: 1.2;
  cursor: pointer;
  box-shadow:
    0 16px 30px -14px var(--accent-strong),
    var(--shadow-soft);
  transition:
    background-color var(--transition),
    transform var(--transition),
    box-shadow var(--transition);
}

.chat-fab:hover {
  background-color: var(--accent-strong);
  transform: translateY(-2px);
  box-shadow:
    0 20px 34px -14px var(--accent-strong),
    var(--shadow-hover);
}

.chat-fab:active {
  transform: translateY(0);
}

.chat-fab:focus-visible {
  outline: 3px solid var(--accent-border);
  outline-offset: 3px;
}

.chat-fab-icono {
  font-size: 1.15rem;
  line-height: 1;
}

/* ---------- Fondo oscuro ---------- */

.chat-fondo {
  position: fixed;
  inset: 0;
  z-index: 55;
  background: rgba(20, 15, 10, 0.38);
  backdrop-filter: blur(2px);
}

.chat-fondo-enter-active,
.chat-fondo-leave-active {
  transition: opacity 240ms ease;
}

.chat-fondo-enter-from,
.chat-fondo-leave-to {
  opacity: 0;
}

/* ---------- Panel lateral ---------- */

.chat-panel {
  position: fixed;
  z-index: 60;
  top: 1rem;
  right: 1rem;
  bottom: 1rem;
  width: min(420px, calc(100vw - 2rem));
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  padding: 1.25rem;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--radius-xl);
  background: var(--surface);
  box-shadow: var(--shadow-hover);
}

.chat-panel::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 3px;
  background: linear-gradient(90deg, var(--accent), var(--gold));
}

.chat-panel-enter-active,
.chat-panel-leave-active {
  transition:
    transform 280ms ease,
    opacity 280ms ease;
}

.chat-panel-enter-from,
.chat-panel-leave-to {
  transform: translateX(105%);
  opacity: 0;
}

/* ---------- Cabecera ---------- */

.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.chat-identidad {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  min-width: 0;
}

.chat-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 2.6rem;
  height: 2.6rem;
  border: 1px solid var(--gold-border);
  border-radius: 50%;
  background: var(--gold-bg);
  font-size: 1.25rem;
}

.chat-heading {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  min-width: 0;
}

.chat-heading h2 {
  font-size: 1.1rem;
}

.chat-badge {
  align-self: flex-start;
  padding: 0.12rem 0.55rem;
  border: 1px solid var(--gold-border);
  border-radius: 999px;
  background: var(--gold-bg);
  color: var(--gold-strong);
  font-family: var(--font-body);
  font-size: 0.66rem;
  font-weight: 700;
  letter-spacing: 0.03em;
}

.chat-cerrar {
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

.chat-cerrar:hover {
  border-color: var(--accent-border);
  background: var(--accent-bg);
  color: var(--accent-strong);
}

.chat-cerrar:focus-visible {
  outline: 3px solid var(--accent-border);
  outline-offset: 2px;
}

.chat-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
}

.card-hint {
  font-size: 0.82rem;
  color: var(--text-soft);
}

/* ---------- Mensajes ---------- */

.chat-mensajes {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
  padding: 0.9rem;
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
  max-width: 88%;
  padding: 0.62rem 0.85rem 0.68rem;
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
  font-size: 0.64rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--gold-strong);
}

.chat-mensaje--user .chat-autor {
  color: var(--accent);
}

.chat-texto {
  font-size: 0.88rem;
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
  padding: 0.65rem 0.85rem;
  border: 1px solid color-mix(in srgb, var(--danger) 30%, transparent);
  border-left: 4px solid var(--danger);
  border-radius: var(--radius-md);
  background: var(--danger-bg);
  color: var(--danger);
  font-size: 0.82rem;
  font-weight: 600;
  line-height: 1.45;
}

/* ---------- Formulario ---------- */

.chat-form {
  display: flex;
  align-items: stretch;
  gap: 0.55rem;
}

.chat-input {
  flex: 1;
  min-width: 0;
  min-height: 3rem;
  padding: 0.6rem 0.75rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--surface);
  color: var(--text-h);
  line-height: 1.45;
  resize: none;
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
  padding-inline: 1.1rem;
}

@media (max-width: 560px) {
  .chat-widget {
    right: 0.9rem;
    bottom: 0.9rem;
  }

  .chat-panel {
    top: 0;
    right: 0;
    bottom: 0;
    width: 100vw;
    border-radius: 0;
    border-width: 0;
    padding: 1rem;
  }

  .chat-mensaje {
    max-width: 94%;
  }
}

@media (max-width: 380px) {
  .chat-form {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
