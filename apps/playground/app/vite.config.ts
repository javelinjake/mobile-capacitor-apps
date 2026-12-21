import { fileURLToPath } from 'node:url'
import { createViteConfig } from '@ld/config-vite'

const root = fileURLToPath(new URL('.', import.meta.url))

/**
 * The component playground: a client-only page that shows every shared component with sample data. No api, no
 * service worker, no native build; `offlineOnly` because it has no data mode to guard.
 */
export default createViteConfig({
  root,
  port: 5180,
  offlineOnly: true,
  meta: { name: 'LD Playground', description: 'Every shared component, in every theme.', themeColor: '#0E0E0E' },
})
