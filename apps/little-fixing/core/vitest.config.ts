import { defineConfig } from 'vitest/config'

/** Files that change something in the game itself: another file in the place of a real one, or a word or a number in it. */
export const HAS_ITS_OWN_COPY = ['tests/big-days-other-ways.spec.ts', 'tests/letters-added.spec.ts', 'tests/rules.spec.ts', 'tests/villages.spec.ts']

/**
 * Some of these play the whole game through, which takes a few seconds on a busy machine. They share what they have read,
 * because reading every line and number in the game again for each file is a third of the time. Nothing they share can be
 * changed (`keep-as-it-was.ts`), so it does not matter what order they go in. A file that has to change something goes on the list.
 */
export default defineConfig({
  test: {
    testTimeout: 30_000,
    projects: [
      { extends: true, test: { name: 'rules', environment: 'node', include: ['tests/**/*.spec.ts'], exclude: HAS_ITS_OWN_COPY, isolate: false, setupFiles: ['tests/keep-as-it-was.ts'] } },
      { extends: true, test: { name: 'with a copy of their own', environment: 'node', include: HAS_ITS_OWN_COPY } },
    ],
  },
})
