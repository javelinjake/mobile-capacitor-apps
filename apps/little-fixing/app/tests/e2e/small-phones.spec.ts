import type { Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { checksum } from '@ld/offline'
import { expect, test } from '@playwright/test'
import { player } from './game'

for (const [way, width, height] of [['upright', 320, 568], ['sideways', 667, 375]] as const) {
  test(`${way} on the smallest phone, all of "Loose or snug?" is in sight at once`, async ({ page }) => {
    // 1. Set up: the sixth day, at the printer in the garage, with a job whose fit is not settled yet
    await page.setViewportSize({ width, height })
    await keep(page, 'day-six.json')
    await page.goto('/')
    await page.getByRole('button', { name: /^Carry on/ }).click()
    await player(page).pressA('Use the printer')

    // 2. Do one thing: go to the bench
    await page.getByRole('button', { name: 'To the bench' }).click()

    // 3. Check: every gap and the test ring can be seen, with nothing under the soft edge at the bottom
    const ring = page.getByRole('button', { name: 'Test ring' })
    await expect(ring).toBeInViewport({ ratio: 1 })
    for (const gap of await page.getByRole('group', { name: 'How much room to leave' }).locator('label').all())
      await expect(gap).toBeInViewport({ ratio: 1 })
    expect(await ring.evaluate((button) => {
      const box = button.closest('.lf-more')!
      const soft = Number(/([\d.]+)px\)/.exec(getComputedStyle(box).maskImage)![1])
      return box.getBoundingClientRect().bottom - soft - button.getBoundingClientRect().bottom
    })).toBeGreaterThanOrEqual(0)
  })
}

/** Leaves a village where the app keeps its own, as if you had been playing on this phone already. */
async function keep(page: Page, file: string) {
  const payload = JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8')) as unknown
  const record = JSON.stringify({ v: 1, seq: 1, sum: checksum(JSON.stringify(payload)), payload })
  await page.addInitScript(kept => localStorage.setItem('CapacitorStorage.lf:village.a', kept), record)
}
