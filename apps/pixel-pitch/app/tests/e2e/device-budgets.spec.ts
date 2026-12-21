import type { CDPSession, Page } from '@playwright/test'
import process from 'node:process'
import { expect, foundClub, test } from './helpers'

// Measures the device budgets (docs/products/pixel-pitch/reference/DEVICE-BUDGETS.md) on an emulated phone in
// Chromium, with the CPU slowed to stand in for a lower-powered Android: opening from cache, frames while a highlight
// plays, and memory after a highlight is opened again and again. A real phone is the measure; this is the repeatable
// stand-in that catches a regression between device runs. Off unless asked for, and never in CI:
//
//   DEVICE_BUDGETS=1 CPU_SLOWDOWN=4 pnpm --filter @ld/app-pixel-pitch exec playwright test device-budgets --project=phone

test.skip(!process.env.DEVICE_BUDGETS, 'Measured on request: DEVICE_BUDGETS=1')

const slowdown = Number(process.env.CPU_SLOWDOWN ?? 4)

async function throttled(page: Page): Promise<CDPSession> {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: slowdown })
  await cdp.send('Performance.enable')
  return cdp
}

async function heapMb(cdp: CDPSession) {
  await cdp.send('HeapProfiler.collectGarbage')
  const { metrics } = await cdp.send('Performance.getMetrics')
  return (metrics.find(metric => metric.name === 'JSHeapUsedSize')?.value ?? 0) / 1024 / 1024
}

/** Frames drawn in `ms`, counted in the page. */
function framesPerSecond(page: Page, ms: number) {
  return page.evaluate(async (span) => {
    let frames = 0
    const start = performance.now()
    await new Promise<void>((done) => {
      const tick = () => {
        frames++
        if (performance.now() - start < span)
          requestAnimationFrame(tick)
        else
          done()
      }
      requestAnimationFrame(tick)
    })
    return frames / ((performance.now() - start) / 1000)
  }, ms)
}

test('device budgets, measured @budget', async ({ page }, info) => {
  test.setTimeout(240_000)
  const results: Record<string, number> = { cpuSlowdown: slowdown }
  await foundClub(page)
  const cdp = await throttled(page)

  // Opening from cache: the club is saved on the device, the app's files are cached; Home is usable.
  const opening: number[] = []
  for (let run = 0; run < 3; run++) {
    const start = Date.now()
    await page.reload()
    await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible()
    opening.push(Date.now() - start)
  }
  results.cachedOpeningMs = Math.round(opening.sort((a, b) => a - b)[1]!)

  // A cup tie told with every highlight: frames while one plays.
  await page.goto('/league?tab=cups')
  await page.getByRole('region', { name: 'Park Shield' }).getByRole('button', { name: 'Play the tie' }).click()
  const replays = page.getByRole('combobox', { name: 'Replays' })
  await replays.selectOption('all')
  const dialog = page.getByRole('dialog', { name: 'Match replay' })
  await expect(dialog).toBeVisible({ timeout: 60_000 })
  results.replayFps = Math.round(await framesPerSecond(page, 2000))
  await replays.selectOption('manual')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()

  // The same highlight opened twelve times: memory after should come back to where it was.
  const before = await heapMb(cdp)
  for (let run = 0; run < 12; run++) {
    await page.getByRole('button', { name: /Watch replay/ }).click()
    await expect(dialog.locator('canvas')).toBeVisible()
    await page.waitForTimeout(400)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  }
  results.heapBeforeMb = Math.round(before * 10) / 10
  results.heapAfterMb = Math.round((await heapMb(cdp)) * 10) / 10

  await info.attach('device-budgets.json', { body: JSON.stringify(results, null, 2), contentType: 'application/json' })
  console.warn(`device budgets ${JSON.stringify(results)}`)
  // Regressions only: the targets themselves are for real phones.
  expect(results.heapAfterMb - results.heapBeforeMb).toBeLessThan(10)
})
