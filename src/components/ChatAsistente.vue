<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useBloqueoScroll } from '../composables/useBloqueoScroll'
import {
  obtenerInfoOllama,
  preguntarAsistente,
  responderConsultaCatalogo,
} from '../services/ollama'

const props = defineProps({
  catalogo: {
    type: Array,
    default: () => [],
  },
})

const sugerencias = [
  '¿Cuántas películas hay en mi cartelera?',
  '¿Qué película me recomiendas ver hoy?',
  '¿Cuál es la mejor calificada?',
  'Recomiéndame ciencia ficción',
]

const infoOllama = obtenerInfoOllama()

const etiquetaOllama = computed(() => {
  if (!infoOllama.esLocal) return 'IA remota · Ollama'
  return infoOllama.usaProxy ? 'IA local · Ollama (proxy)' : 'IA local · Ollama'
})

const detalleOllama = computed(
  () => `${infoOllama.modelo} · ${infoOllama.url}`,
)

const mensajeBienvenida = {
  rol: 'assistant',
  contenido:
    '¡Bienvenido a la sala! Soy tu asistente de cine. Pregúntame qué ver según tu cartelera o pídeme recomendaciones por género, ánimo o director.',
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

useBloqueoScroll(abierto)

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
})

function usarSugerencia(texto) {
  if (cargando.value) return
  entrada.value = texto
  enviar()
}

async function enviar() {
  const texto = entrada.value.trim()
  if (!texto || cargando.value) return

  const historial = mensajes.value
    .filter((mensaje) => !mensaje.local)
    .map((mensaje) => ({
      role: mensaje.rol === 'user' ? 'user' : 'assistant',
      content: mensaje.contenido,
    }))

  const mensajeUsuario = {
    id: crearId('usuario'),
    rol: 'user',
    contenido: texto,
  }
  mensajes.value.push(mensajeUsuario)
  entrada.value = ''
  error.value = ''
  cargando.value = true

  try {
    const respuestaLocal = responderConsultaCatalogo(texto, props.catalogo)
    const respuesta =
      respuestaLocal ??
      (await preguntarAsistente({
        historial: [...historial, { role: 'user', content: texto }],
        catalogo: props.catalogo,
      }))
    mensajes.value.push({
      id: crearId('asistente'),
      rol: 'assistant',
      contenido: respuesta,
      local: Boolean(respuestaLocal),
    })
  } catch (fallo) {
    // Quita el mensaje fallido del historial y devuelve el texto al campo
    // para que el usuario pueda reintentar sin duplicar la pregunta.
    const indice = mensajes.value.findIndex((mensaje) => mensaje.id === mensajeUsuario.id)
    if (indice !== -1) mensajes.value.splice(indice, 1)
    if (!entrada.value.trim()) entrada.value = texto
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
            <span class="chat-avatar" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 3l1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8L5.5 9.5l4.8-1.7L12 3z" />
                <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z" />
              </svg>
            </span>
            <div class="chat-heading">
              <h2 id="chat-title">Asistente de cine</h2>
              <span
                class="chat-badge"
                :class="{ 'chat-badge--remota': !infoOllama.esLocal }"
                :title="detalleOllama"
              >
                <span class="badge-dot" aria-hidden="true"></span>
                {{ etiquetaOllama }}
              </span>
            </div>
          </div>
          <button
            type="button"
            class="chat-cerrar"
            aria-label="Cerrar chat"
            @click="cerrarChat"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </header>

        <div class="chat-toolbar">
          <p class="card-hint">
            {{ catalogo.length }}
            {{ catalogo.length === 1 ? 'película' : 'películas' }} en tu cartelera
          </p>
          <button
            type="button"
            class="btn btn--ghost btn--sm"
            :disabled="cargando || (mensajes.length <= 1 && !error)"
            @click="limpiarChat"
          >
            Limpiar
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

          <div v-if="mensajes.length === 1 && !cargando" class="chat-sugerencias">
            <button
              v-for="sugerencia in sugerencias"
              :key="sugerencia"
              type="button"
              class="sugerencia-chip"
              @click="usarSugerencia(sugerencia)"
            >
              {{ sugerencia }}
            </button>
          </div>

          <div v-if="cargando" class="chat-mensaje chat-mensaje--assistant chat-pensando" role="status">
            <span class="chat-autor">Asistente</span>
            <p class="chat-texto">
              <span class="chat-puntos" aria-hidden="true"><span></span><span></span><span></span></span>
              Pensando…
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
            placeholder="Ej. Recomiéndame algo de ciencia ficción…"
            :disabled="cargando"
            @keydown="manejarTecla"
          ></textarea>
          <button
            type="submit"
            class="btn chat-send"
            :disabled="cargando || !entrada.trim()"
            :aria-label="cargando ? 'Pensando' : 'Enviar mensaje'"
          >
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m22 2-7 20-4-9-9-4 20-7z" />
              <path d="M22 2 11 13" />
            </svg>
            <span class="send-text">{{ cargando ? '…' : 'Enviar' }}</span>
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
      <span class="chat-fab-dot" aria-hidden="true"></span>
      <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M21 12a8 8 0 0 1-8 8H7l-4 3 1.2-4.8A8 8 0 1 1 21 12z" />
      </svg>
      <span class="chat-fab-texto">Asistente IA</span>
    </button>
  </div>
</template>

<style scoped>
.chat-widget {
  position: fixed;
  right: 1.3rem;
  bottom: 1.3rem;
  z-index: 50;
}

/* ---------- Botón flotante ---------- */

.chat-fab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.85rem 1.28rem;
  border: 1px solid rgba(255, 140, 146, 0.35);
  border-radius: 999px;
  background: linear-gradient(135deg, var(--accent-strong) 0%, var(--accent) 55%, var(--accent-deep) 100%);
  color: #fff;
  font-size: 0.9rem;
  font-weight: 700;
  letter-spacing: 0.015em;
  line-height: 1.2;
  cursor: pointer;
  box-shadow:
    0 12px 24px -14px rgba(229, 9, 20, 0.55),
    0 8px 16px -12px rgba(0, 0, 0, 0.85);
  transition:
    transform var(--transition),
    box-shadow var(--transition),
    border-color var(--transition);
}

.chat-fab:hover {
  border-color: rgba(255, 200, 200, 0.6);
  transform: translateY(-3px);
  box-shadow:
    0 14px 26px -14px rgba(229, 9, 20, 0.65),
    0 8px 18px -12px rgba(0, 0, 0, 0.9);
}

.chat-fab:active {
  transform: translateY(0);
}

.chat-fab:focus-visible {
  outline: 3px solid var(--accent-border);
  outline-offset: 3px;
}

.chat-fab-dot {
  position: absolute;
  top: 2px;
  right: 4px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #fff;
  border: 2px solid var(--accent-deep);
}

/* ---------- Fondo oscuro ---------- */

.chat-fondo {
  position: fixed;
  inset: 0;
  z-index: 55;
  background: rgba(2, 1, 2, 0.76);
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
  width: min(430px, calc(100vw - 2rem));
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  padding: 1.3rem;
  overflow: hidden;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-xl);
  background: linear-gradient(180deg, #140d0e 0%, #0b0708 100%);
  box-shadow:
    0 20px 44px -22px rgba(0, 0, 0, 0.95),
    0 0 0 1px rgba(229, 9, 20, 0.2);
}

.chat-panel::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 3px;
  background: linear-gradient(90deg, var(--accent-deep), var(--accent-strong), var(--accent-deep));
}

.chat-panel-enter-active,
.chat-panel-leave-active {
  transition:
    transform 280ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 240ms ease;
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
  gap: 0.75rem;
  min-width: 0;
}

.chat-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 2.65rem;
  height: 2.65rem;
  border: 1px solid var(--accent-border);
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(229, 9, 20, 0.26), rgba(100, 5, 10, 0.2));
  color: var(--highlight-soft);
}

.chat-heading {
  display: flex;
  flex-direction: column;
  gap: 0.22rem;
  min-width: 0;
}

.chat-heading h2 {
  font-size: 1.12rem;
}

.chat-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.36rem;
  align-self: flex-start;
  padding: 0.14rem 0.56rem;
  border: 1px solid var(--accent-border);
  border-radius: 999px;
  background: var(--accent-bg);
  color: var(--highlight-soft);
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.badge-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--accent-strong);
}

.chat-badge--remota {
  border-color: rgba(255, 196, 92, 0.45);
  background: rgba(255, 196, 92, 0.12);
  color: #ffd08a;
}

.chat-badge--remota .badge-dot {
  background: #ffc45c;
}

.chat-cerrar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 2.25rem;
  height: 2.25rem;
  border: 1px solid var(--border-strong);
  border-radius: 50%;
  background: rgba(20, 14, 15, 0.9);
  color: var(--text-h);
  cursor: pointer;
  transition:
    background-color var(--transition),
    border-color var(--transition),
    color var(--transition);
}

.chat-cerrar:hover {
  border-color: var(--accent);
  background: var(--accent-bg);
  color: #fff;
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
  font-size: 0.8rem;
  color: var(--text-soft);
}

/* ---------- Mensajes ---------- */

.chat-mensajes {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 0.95rem;
  overflow-y: auto;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background:
    radial-gradient(460px 220px at 100% 0%, rgba(229, 9, 20, 0.14), transparent 70%),
    rgba(6, 4, 5, 0.9);
}

.chat-mensaje {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  align-self: flex-start;
  max-width: 88%;
  padding: 0.66rem 0.9rem 0.72rem;
  border: 1px solid var(--border-strong);
  border-radius: 16px;
  border-bottom-left-radius: 5px;
  background: var(--surface-elevated);
  box-shadow: var(--shadow-soft);
  animation: chat-aparecer 220ms ease both;
}

.chat-mensaje--user {
  align-self: flex-end;
  border-color: var(--accent-border);
  border-bottom-left-radius: 16px;
  border-bottom-right-radius: 5px;
  background: linear-gradient(135deg, rgba(229, 9, 20, 0.24), rgba(110, 6, 12, 0.26));
}

.chat-autor {
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-soft);
}

.chat-mensaje--user .chat-autor {
  color: var(--highlight-soft);
}

.chat-texto {
  font-size: 0.87rem;
  line-height: 1.55;
  color: var(--text-h);
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.chat-sugerencias {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  margin-top: 0.25rem;
}

.sugerencia-chip {
  align-self: flex-start;
  padding: 0.44rem 0.78rem;
  border: 1px solid var(--accent-border);
  border-radius: 999px;
  background: rgba(229, 9, 20, 0.09);
  color: var(--highlight-soft);
  font-size: 0.78rem;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition:
    background-color var(--transition),
    border-color var(--transition),
    color var(--transition),
    transform var(--transition);
}

.sugerencia-chip:hover {
  border-color: var(--accent-strong);
  background: var(--accent);
  color: #fff;
  transform: translateX(3px);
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
  gap: 0.22rem;
}

.chat-puntos span {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--accent-strong);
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
    transform: translateY(6px);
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
  border: 1px solid rgba(255, 69, 82, 0.35);
  border-left: 3px solid var(--danger);
  border-radius: var(--radius-md);
  background: var(--danger-bg);
  color: var(--danger);
  font-size: 0.81rem;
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
  min-height: 3.1rem;
  padding: 0.62rem 0.8rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  background: rgba(6, 4, 5, 0.9);
  color: var(--text-h);
  font-size: 0.88rem;
  line-height: 1.45;
  resize: none;
  transition:
    border-color var(--transition),
    box-shadow var(--transition);
}

.chat-input::placeholder {
  color: var(--text-soft);
  opacity: 0.78;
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
  opacity: 0.65;
  cursor: not-allowed;
}

.chat-send {
  padding-inline: 1rem;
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
