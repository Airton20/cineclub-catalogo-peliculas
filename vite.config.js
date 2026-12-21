import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

const carpetaProyecto = path.dirname(fileURLToPath(import.meta.url))

// Expone como módulo virtual la lista de pósters fijos de public/posters.
// Así basta con dejar una imagen en esa carpeta para que aparezca en el
// formulario y se sirva como ruta web (/posters/archivo.jpg) en todos los
// dispositivos que entren por localhost o por la IP de la red local.
function postersLocales() {
  const idVirtual = 'virtual:posters'
  const idResuelto = `\0${idVirtual}`
  const carpeta = path.resolve(carpetaProyecto, 'public/posters')
  const extensiones = /\.(jpe?g|png|webp|avif|gif|svg)$/i

  const listarPosters = () => {
    try {
      return fs
        .readdirSync(carpeta)
        .filter((archivo) => extensiones.test(archivo))
        .sort((a, b) => a.localeCompare(b, 'es'))
        .map((archivo) => `/posters/${encodeURIComponent(archivo)}`)
    } catch {
      return []
    }
  }

  return {
    name: 'posters-locales',
    resolveId(id) {
      if (id === idVirtual) return idResuelto
    },
    load(id) {
      if (id === idResuelto) {
        return `export default ${JSON.stringify(listarPosters())}`
      }
    },
    configureServer(server) {
      server.watcher.add(carpeta)
      const recargar = (archivo) => {
        if (!archivo.startsWith(carpeta)) return
        const modulo = server.moduleGraph.getModuleById(idResuelto)
        if (modulo) server.moduleGraph.invalidateModule(modulo)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('add', recargar)
      server.watcher.on('unlink', recargar)
    },
  }
}

// Reenvía /ollama/* a Ollama en localhost. Así el navegador puede usar el chat
// aunque entre por la IP de la red local, sin exponer Ollama ni depender de CORS.
const proxyOllama = {
  '/ollama': {
    target: 'http://127.0.0.1:11434',
    changeOrigin: true,
    rewrite: (ruta) => ruta.replace(/^\/ollama/, ''),
    configure: (proxy) => {
      // Ollama rechaza con 403 los orígenes que no sean locales (protección
      // contra DNS rebinding). Al reenviar desde Vite quitamos Origin; el
      // destino sigue siendo 127.0.0.1:11434 y no se expone a la red.
      proxy.on('proxyReq', (proxyReq) => {
        proxyReq.removeHeader('origin')
      })
    },
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), postersLocales()],
  server: {
    host: true,
    port: 8080,
    strictPort: true,
    proxy: proxyOllama,
  },
  preview: {
    host: true,
    port: 8080,
    strictPort: true,
    proxy: proxyOllama,
  },
})
