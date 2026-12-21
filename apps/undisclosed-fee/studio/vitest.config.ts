import { defineConfig } from 'vitest/config'

// Only the server's own pieces are tested here; the review logic is tested in the pipeline.
export default defineConfig({ test: { include: ['tests/**/*.spec.ts'], environment: 'node' } })
