import { fileURLToPath } from 'node:url'
import { createViteConfig } from '@ld/config-vite'

const root = fileURLToPath(new URL('.', import.meta.url))

/**
 * Studio's screens. `pnpm studio` serves them from server/main.ts, which also answers `/api`; nothing is deployed.
 * `offlineOnly` because there is no data mode: the data is the pipeline's database on this computer.
 */
export default createViteConfig({
  root,
  port: 5190,
  offlineOnly: true,
  meta: { name: 'Undisclosed Fee Studio', description: 'Review the questions the pipeline makes.', themeColor: '#0E0E0E' },
})
