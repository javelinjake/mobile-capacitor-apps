import process from 'node:process'
import { defineConfig, devices, type PlaywrightTestConfig } from '@playwright/test'

export interface CreatePlaywrightConfigOptions {
  testDir?: string
  previewPort?: number
  /** False for a phone-only app: the tablet project is left out. */
  tablet?: boolean
  /** A landscape-only app: the phone and tablet projects are rotated, so the tests see the screen the player sees. */
  landscape?: boolean
  /** Environment for the dev server. Default: mock data. An app with no backend passes its own. */
  serverEnv?: Record<string, string>
}

/**
 * Mobile-first projects: Android phone, iOS phone (WebKit) and tablet.
 * Offline flows toggle `context.setOffline(true)` inside the test after the first load.
 *
 * In CI only the smoke test runs, whatever the command line asks for: the happy paths tagged `@smoke`, on the Android
 * phone (the runner's Google Chrome), stopping at the first failure and within three minutes. The full suite is local (AGENTS.md, "End-to-end tests").
 */
export function createPlaywrightConfig(options: CreatePlaywrightConfigOptions = {}): PlaywrightTestConfig {
  const { testDir = './tests/e2e', tablet = true, landscape = false, serverEnv } = options
  // E2E_PORT moves the dev server, so two checkouts can run their suites at once.
  const previewPort = Number(process.env.E2E_PORT) || options.previewPort || 4173
  const ci = Boolean(process.env.CI || process.env.GITHUB_ACTIONS)
  // CI uses the Google Chrome already on the runner: installing Playwright's own browser and its system packages often
  // stalls for minutes on the package mirror.
  const phone = { name: 'phone', use: { ...devices[landscape ? 'Pixel 7 landscape' : 'Pixel 7'], ...(ci ? { channel: 'chrome' } : {}) } }

  return defineConfig({
    testDir,
    fullyParallel: true,
    ...(ci
      ? {
          grep: /@smoke/,
          forbidOnly: true,
          retries: 0,
          maxFailures: 1,
          workers: 2,
          globalTimeout: 3 * 60_000,
          reporter: [['list'], ['github']],
        }
      : { reporter: 'list' }),
    use: {
      baseURL: `http://localhost:${previewPort}`,
      trace: 'on-first-retry',
    },
    projects: ci
      ? [phone]
      : [
          phone,
          { name: 'phone-ios', use: { ...devices[landscape ? 'iPhone 15 landscape' : 'iPhone 15'] } },
          ...(tablet ? [{ name: 'tablet', use: { ...devices[landscape ? 'iPad Pro 11 landscape' : 'iPad Pro 11'] } }] : []),
        ],
    webServer: {
      command: `pnpm dev --port ${previewPort} --strictPort`,
      url: `http://localhost:${previewPort}`,
      reuseExistingServer: !ci,
      timeout: 120_000,
      env: {
        ...process.env,
        VITE_BUILD_TARGET: 'web',
        VITE_DATA_MODE: process.env.VITE_DATA_MODE ?? 'mock',
        VITE_API_URL: process.env.VITE_API_URL ?? 'http://localhost:3001',
        VITE_FRONTEND_URL: process.env.VITE_FRONTEND_URL ?? `http://localhost:${previewPort}`,
        ...serverEnv,
      },
    },
  })
}
