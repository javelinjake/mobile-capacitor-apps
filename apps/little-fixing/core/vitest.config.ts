import { defineConfig } from 'vitest/config'

// Some of these play the whole game through, which takes a few seconds on a busy machine.
export default defineConfig({ test: { environment: 'node', include: ['tests/**/*.spec.ts'], testTimeout: 30_000 } })
