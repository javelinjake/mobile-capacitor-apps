import { fileURLToPath } from 'node:url'
import { createVitestConfig } from '@ld/config-vitest'

const config = createVitestConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
})

export default {
  ...config,
  resolve: {
    ...config.resolve,
    alias: {
      ...config.resolve?.alias,
      'virtual:pwa-register': fileURLToPath(new URL('../../../packages/pwa/src/register-stub.ts', import.meta.url)),
    },
  },
}
