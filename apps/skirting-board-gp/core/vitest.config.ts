import { defineConfig } from 'vitest/config'

// These tests play whole seasons and rank every plan for a thousand races. On a busy machine that is slow, not wrong.
export default defineConfig({ test: { environment: 'node', include: ['tests/**/*.spec.ts'], testTimeout: 30_000 } })
