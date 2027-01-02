import { defineConfig } from 'vitest/config'

// Some of these play a whole week of digging. On a busy machine that is slow, not wrong.
export default defineConfig({ test: { environment: 'node', include: ['tests/**/*.spec.ts'], testTimeout: 30_000 } })
