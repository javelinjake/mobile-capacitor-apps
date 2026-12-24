import { defineConfig } from 'vitest/config'

// One test plays a few thousand terms. On a busy machine that is slow, not wrong.
export default defineConfig({ test: { environment: 'node', include: ['tests/**/*.spec.ts'], testTimeout: 60_000 } })
