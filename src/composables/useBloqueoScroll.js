import { onBeforeUnmount, watch } from 'vue'

let bloqueosActivos = 0

function aplicarBloqueo() {
  if (typeof document === 'undefined') return
  document.body.style.overflow = bloqueosActivos > 0 ? 'hidden' : ''
}

/**
 * Bloquea el desplazamiento del documento mientras `esBloqueado` sea verdadero.
 * Usa un contador compartido para que varios elementos (modales, chat) puedan
 * bloquear el scroll a la vez sin desbloquearlo antes de tiempo.
 */
function useBloqueoScroll(esBloqueado) {
  let bloqueado = false

  const actualizar = (valor) => {
    const nuevo = Boolean(valor)
    if (nuevo === bloqueado) return
    bloqueado = nuevo
    bloqueosActivos = Math.max(0, bloqueosActivos + (nuevo ? 1 : -1))
    aplicarBloqueo()
  }

  watch(esBloqueado, actualizar, { immediate: true })

  onBeforeUnmount(() => actualizar(false))
}

export { useBloqueoScroll }
