import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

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
  plugins: [vue()],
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
