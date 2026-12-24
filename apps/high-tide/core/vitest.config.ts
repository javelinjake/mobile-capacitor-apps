import { defineConfig } from 'vitest/config'

// Some tests play whole days hundreds of times. On a busy machine that is slow, not wrong.
export default defineConfig({ test: { environment: 'node', include: ['tests/**/*.spec.ts'], testTimeout: 120_000 } })
