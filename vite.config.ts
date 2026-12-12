import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type ProxyOptions } from 'vite'

const PROJECT_NAME = 'hw01-art'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd())
  const contact = env.VITE_AIC_CONTACT?.trim()

  const headers = {
    'AIC-User-Agent': contact ? `${PROJECT_NAME} (${contact})` : PROJECT_NAME,
  }

  // The AIC API and IIIF image server reject requests without the AIC-User-Agent
  // header (HTTP 403). A browser cannot send that header in a CORS preflight or
  // with an <img> request, so the proxy adds it.
  const aicProxy: Record<string, ProxyOptions> = {
    '/api/aic': {
      target: 'https://api.artic.edu',
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/api\/aic/, '/api/v1'),
      headers,
    },
    '/iiif': {
      target: 'https://www.artic.edu',
      changeOrigin: true,
      headers,
    },
  }

  return {
    plugins: [react(), tailwindcss()],
    server: { proxy: aicProxy },
    preview: { proxy: aicProxy },
  }
})
