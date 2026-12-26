import { fileURLToPath } from 'node:url'
import { createVitestConfig } from '@ld/config-vitest'

const config = createVitestConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
})

export default {
  ...config,
  // As in core: some of these paint the whole village or play the game through, which takes a few seconds on a busy machine.
  test: { ...config.test, testTimeout: 30_000 },
  resolve: {
    ...config.resolve,
    alias: {
      ...config.resolve?.alias,
      'virtual:pwa-register': fileURLToPath(new URL('../../../packages/pwa/src/register-stub.ts', import.meta.url)),
    },
  },
}
