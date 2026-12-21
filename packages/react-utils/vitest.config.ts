import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Pure logic runs in node; a hook test opts into jsdom with a `@vitest-environment jsdom` comment.
    environment: 'node',
    include: ['tests/**/*.spec.ts', 'tests/**/*.spec.tsx'],
  },
})
