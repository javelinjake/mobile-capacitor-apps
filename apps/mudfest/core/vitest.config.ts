import { defineConfig } from 'vitest/config'

// Some of these play whole weekends. On a busy machine that is slow, not wrong.
export default defineConfig({ test: { environment: 'node', include: ['tests/**/*.spec.ts'], testTimeout: 60_000 } })
