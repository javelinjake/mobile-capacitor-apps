import { cloudflareTest } from '@cloudflare/vitest-plugin'
import { defineConfig } from 'vitest/config'

// Runs the Worker and its Durable Objects inside workerd (the real Workers runtime, locally), from wrangler.jsonc.
export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: { bindings: { ALLOWED_ORIGINS: 'https://roomsnug.example,capacitor://localhost', DEVICE_SALT: 'test-salt' } },
    }),
  ],
  test: { include: ['tests/integration/**/*.spec.ts'] },
})
