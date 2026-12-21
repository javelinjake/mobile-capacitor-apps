import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    // vite-plugin-pwa makes this module in an app's build. Tests replace it with vi.mock; the alias only lets it resolve.
    alias: { 'virtual:pwa-register': fileURLToPath(new URL('./src/register-stub.ts', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.spec.ts', 'tests/**/*.spec.tsx'],
  },
})
