import type { Page } from '@playwright/test'
import { Buffer } from 'node:buffer'
import { expect, test } from '@playwright/test'
import { freshGarage, PLACE_LOADS, startFrom } from './helpers'

/** A picture of a red car, side on with its front on the left, in front of a plain wall. */
async function photoOfACar(page: Page) {
  const url = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 880
    canvas.height = 600
    const pen = canvas.getContext('2d')!
    const box = (colour: string, x: number, y: number, w: number, h: number) => {
      pen.fillStyle = colour
      pen.fillRect(x, y, w, h)
    }
    const disc = (colour: string, x: number, y: number, r: number) => {
      pen.fillStyle = colour
      pen.beginPath()
      pen.arc(x, y, r, 0, Math.PI * 2)
      pen.fill()
    }
    box('#aab8be', 0, 0, 880, 384)
    box('#968064', 0, 384, 880, 216)
    box('#ce2822', 184, 304, 528, 56)
    box('#e2e2de', 184, 360, 528, 48)
    box('#ce2822', 416, 192, 296, 112)
    box('#1c1e22', 464, 240, 120, 56)
    for (const x of [280, 620]) {
      disc('#18181a', x, 432, 52)
      disc('#b4b8be', x, 432, 26)
    }
    return canvas.toDataURL('image/png')
  })
  return { name: 'car.png', mimeType: 'image/png', buffer: Buffer.from(url.split(',')[1]!, 'base64') }
}

test.describe('a photo of a real car', () => {
  test('becomes a car made of bricks that can be put right, kept and driven', async ({ page }) => {
    await freshGarage(page)
    await page.goto('/starter')
    await page.getByRole('button', { name: /From a photo/ }).click()
    const choosing = page.waitForEvent('filechooser')
    await page.getByRole('button', { name: 'Choose one' }).click()
    await (await choosing).setFiles(await photoOfACar(page))

    await expect(page.getByAltText('Your car in bricks')).toBeVisible({ timeout: 20_000 })
    await expect(page.getByRole('button', { name: /^Drive/ })).toBeEnabled({ timeout: 20_000 })
    await expect(page.getByRole('radio', { name: 'Front on the left' })).toBeChecked()

    // Move a ring, and it is read again.
    const ring = page.getByRole('button', { name: /^Left wheel/ })
    await ring.focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('button', { name: /^Drive/ })).toBeEnabled({ timeout: 20_000 })

    // Every red square turns blue at once, and the phone's Back button only closes this screen.
    await page.getByRole('button', { name: 'Colours' }).click()
    const red = page.getByRole('button', { name: /from the front: Red$/ })
    await expect(red.nth(8)).toBeVisible()
    await expect(page.getByRole('button', { name: /from the front: Clear blue$/ }).first()).toBeVisible()
    await page.getByRole('radio', { name: 'Swap all' }).click()
    await page.getByRole('radio', { name: 'Blue', exact: true }).click()
    await red.first().click()
    await expect(red).toHaveCount(0)
    await page.goBack()

    await page.getByRole('button', { name: /^Drive/ }).click()
    await expect(page).toHaveURL(/\/play\?car=/)
    await page.goto('/')
    await expect(page.getByText('Photo car').first()).toBeVisible()
  })
})

test.describe('ways to play', () => {
  test('challenges are sorted into motor and no motor, and free drive has every place', async ({ page }) => {
    await startFrom(page, 'Racer')
    await page.goto('/play')
    await expect(page.getByRole('button', { name: /Rug Grand Prix/ })).toBeVisible()
    await page.getByRole('tab', { name: 'No motor' }).click()
    await expect(page.getByRole('button', { name: /Ramp Run/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /Rug Grand Prix/ })).toHaveCount(0)
    await page.getByRole('tab', { name: 'Free drive' }).click()
    await expect(page.getByRole('button', { name: /Living room/ })).toBeVisible()
  })

  test('there is a Slide button with a motor, and no pedals to press without one', async ({ page }) => {
    await startFrom(page, 'Racer')
    const car = new URL(page.url()).pathname.split('/').at(-1)
    await page.goto(`/run/kitchen_drift?car=${car}`)
    await expect(page.getByRole('button', { name: 'Slide' })).toBeVisible(PLACE_LOADS)
    await page.goto(`/run/kitchen_sprint?car=${car}`)
    await expect(page.getByRole('button', { name: 'Brake' })).toBeVisible(PLACE_LOADS)
    await expect(page.getByRole('button', { name: 'Slide' })).toHaveCount(0)
  })
})
