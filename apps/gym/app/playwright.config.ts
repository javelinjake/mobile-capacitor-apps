import process from 'node:process'
import { createPlaywrightConfig } from '@ld/config-playwright'
import { appMeta } from './app.meta'

const config = createPlaywrightConfig({ tablet: appMeta.tablet })
const production = process.env.GYM_E2E_PRODUCTION === '1' && !process.env.CI && !process.env.GITHUB_ACTIONS
const port = Number(process.env.E2E_PORT) || 4173

export default production
  ? {
      ...config,
      webServer: {
        ...config.webServer,
        command: `pnpm build && pnpm preview --port ${port} --strictPort`,
        url: `http://localhost:${port}`,
        reuseExistingServer: false,
        timeout: 120_000,
      },
    }
  : config
