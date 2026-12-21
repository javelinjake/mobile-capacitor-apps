import { defineConfig } from 'vitest/config'

// Everything that needs no Workers runtime. The room object itself is tested by `test:integration`.
export default defineConfig({ test: { environment: 'node', include: ['tests/unit/**/*.spec.ts'] } })
