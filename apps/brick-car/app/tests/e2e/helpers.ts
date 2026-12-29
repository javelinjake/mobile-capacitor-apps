import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

/** A fresh player: nothing saved, so the garage is empty and the two big actions show. */
export async function freshGarage(page: Page) {
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Build a car' })).toBeVisible()
}

/** A place loads its photo and objects before the controls show: seconds, on a machine drawing them in software. */
export const PLACE_LOADS = { timeout: 20_000 }

/** Chooses a starter and lands in the builder with that car open. */
export async function startFrom(page: Page, starter: 'Racer' | 'Buggy' | 'Start empty') {
  await page.goto('/starter')
  await page.getByRole('button', { name: new RegExp(starter, 'i') }).click()
  await expect(page).toHaveURL(/\/build\//, PLACE_LOADS)
  await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible()
}

/** Runs the simulation forward by hand until the page leaves the run screen (the pane may be too slow in real time). */
export async function finishRun(page: Page) {
  // Up to about 30 s on its own (the stage, a few seconds of real time, then 40 steps), which is the whole default test
  // timeout on a CI runner drawing WebGL in software. A test that drives a run to the end gets three times as long.
  test.slow()
  await page.waitForFunction(() => Boolean((window as unknown as { __stage?: unknown }).__stage), undefined, { timeout: 20000 })
  await page.waitForTimeout(3600)
  for (let step = 0; step < 40; step++) {
    if (!page.url().includes('/run/'))
      break
    await page.evaluate(() => (window as unknown as { __stage: { advance: (ms: number) => void } }).__stage.advance(1000))
    await page.waitForTimeout(120)
  }
  await expect(page).toHaveURL(/\/results\//, { timeout: 15000 })
}
