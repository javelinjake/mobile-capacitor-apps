import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import { validateEnv } from '@/config/env.config'
import { startCrashReports } from '@/lib/telemetry/crash-reports'
import { applyTheme, themeFor } from '@/lib/theme/apply-theme'
import '@/assets/base.css'

const root = document.getElementById('root')

if (!root)
  throw new Error('Missing #root')

try {
  validateEnv()
  void startCrashReports()
  applyTheme(themeFor())
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
catch (error) {
  root.textContent = error instanceof Error ? error.message : 'The app failed to start'
}
