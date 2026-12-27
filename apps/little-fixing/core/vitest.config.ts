import { defineConfig } from 'vitest/config'

export const SWAPS_A_FILE = ['tests/letters-added.spec.ts', 'tests/rules.spec.ts']

/**
 * Some of these play the whole game through, which takes a few seconds on a busy machine. They share what they have read,
 * because reading every line and number in the game again for each file is a third of the time. Two of them put another file
 * in the place of a real one with `vi.mock`, so they each have a copy of their own: a new one that does goes on the list.
 */
export default defineConfig({
  test: {
    testTimeout: 30_000,
    projects: [
      { extends: true, test: { name: 'rules', environment: 'node', include: ['tests/**/*.spec.ts'], exclude: SWAPS_A_FILE, isolate: false } },
      { extends: true, test: { name: 'with a file swapped', environment: 'node', include: SWAPS_A_FILE } },
    ],
  },
})
