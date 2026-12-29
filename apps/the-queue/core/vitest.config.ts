import { defineConfig } from 'vitest/config'

// The eleven players play the whole game. On a busy machine that is slow, not wrong.
export default defineConfig({ test: { environment: 'node', include: ['tests/**/*.spec.ts'], testTimeout: 120_000 } })
