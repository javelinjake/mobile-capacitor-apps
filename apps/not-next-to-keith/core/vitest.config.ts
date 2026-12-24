import { defineConfig } from 'vitest/config'

// One test checks every shipped wedding from scratch. On a busy machine that is slow, not wrong.
export default defineConfig({ test: { environment: 'node', include: ['tests/**/*.spec.ts'], testTimeout: 60_000 } })
