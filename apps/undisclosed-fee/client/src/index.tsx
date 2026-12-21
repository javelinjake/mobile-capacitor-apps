import type { ClientSetup } from './config/client'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { setupClient } from './config/client'
import { validateEnv } from './config/env.config'
import { startCrashReports } from './lib/telemetry/crash-reports'

export type { ClientMeta, ClientSetup } from './config/client'

/**
 * Starts Undisclosed Fee for one sport. An edition's `main.tsx` imports its stylesheet and calls this with its
 * `app.meta.ts`, its edition from `@ld/undisclosed-fee-core/editions/<sport>` and its seed content.
 */
export function startClient(setup: ClientSetup) {
  const root = document.getElementById('root')

  if (!root)
    throw new Error('Missing #root')

  try {
    setupClient(setup)
    validateEnv()
    void startCrashReports()
    createRoot(root).render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  }
  catch (error) {
    root.textContent = error instanceof Error ? error.message : 'The app failed to start'
  }
}
