import { defineConfig } from '@playwright/test'
import base from './playwright.config'

/**
 * Takes pictures and tests nothing: `pnpm --filter @ld/app-the-queue pictures`. It saves all 15 screens beside their
 * designs in docs/the-queue/pictures, and the four for the stores in store/. Run it again when a screen changes.
 */
export default defineConfig({
  ...base,
  testDir: './tests/pictures',
  testMatch: '**/*.pictures.ts',
  projects: [{ name: 'pictures' }],
  use: { ...base.use, hasTouch: true, trace: 'off' },
})
