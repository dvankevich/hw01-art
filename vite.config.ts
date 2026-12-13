/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type ProxyOptions } from 'vite'

const PROJECT_NAME = 'hw01-art'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Prefix AIC_ (not VITE_): Vite never exposes these variables to client code.
  const env = loadEnv(mode, process.cwd(), 'AIC_')
  const contact = env.AIC_CONTACT?.trim()
  // A header value must be printable ASCII. Keep in sync with server.js.
  const validContact = contact && /^[\x20-\x7e]+$/.test(contact) ? contact : undefined
  if (contact && !validContact) {
    console.warn(
      'AIC_CONTACT contains characters outside printable ASCII. ' +
        `Sending "AIC-User-Agent: ${PROJECT_NAME}" without a contact.`,
    )
  }

  const headers = {
    'AIC-User-Agent': validContact ? `${PROJECT_NAME} (${validContact})` : PROJECT_NAME,
  }

  // The AIC API and IIIF image server reject requests without the AIC-User-Agent
  // header (HTTP 403). A browser cannot send that header in a CORS preflight or
  // with an <img> request, so the proxy adds it. Production: server.js.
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
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}', 'server.test.js'],
      coverage: {
        provider: 'v8',
        include: ['src/**', 'server.js'],
        exclude: ['src/main.tsx', 'src/test/**', '**/*.test.*'],
      },
    },
  }
})
