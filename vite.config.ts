import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import vercel from './vercel.json' with { type: 'json' }

const siteHeaders = vercel.headers.find(({ source }) => source === '/(.*)')?.headers ?? []

export default defineConfig({
  plugins: [react(), tailwindcss()],
  worker: { format: 'es' },
  build: {
    // Inlined data: URLs for fonts would be blocked by the content security policy.
    assetsInlineLimit: 0,
  },
  preview: {
    // Browser tests run against the preview server, so they catch anything the deployed policy would block.
    headers: Object.fromEntries(siteHeaders.map(({ key, value }) => [key, value])),
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
})
