import { lapWords } from '@ld/one-lap-core'
import { expect, test } from '@playwright/test'
import { CHRISTMAS_EVE, driveLap, openApp, steerWith, TODAY, world, writtenLap } from './driver'

const quick = writtenLap(TODAY)
const ordinary = writtenLap(TODAY, 'ordinary')

test('a lap goes in the table, and takes the time the server would give it', { tag: '@smoke' }, async ({ page }) => {
  await openApp(page, { isTaught: false })
  await expect(page.getByRole('heading', { name: 'Harbour Hairpins' })).toBeVisible()
  await page.getByRole('button', { name: 'Drive' }).click()
  await page.getByRole('button', { name: 'Got it' }).click()
  await expect(page.getByText('Press a side to go')).toBeVisible()

  await driveLap(page, quick)
  await expect(page.getByRole('heading', { name: 'First lap in' })).toBeVisible()
  await expect(page.getByTestId('result-time')).toHaveText(lapWords(quick.steps))
  await expect(page.getByText('Top of the table.')).toBeVisible()

  await page.getByRole('button', { name: 'Full table' }).click()
  await expect(page.getByRole('listitem').first()).toContainText(`You${lapWords(quick.steps)}`)
  // It is the server's now, and not only this phone's.
  await expect.poll(async () => (await world(page))?.laps.map(lap => lap.steps)).toEqual([quick.steps])
})

test('a link opens today’s track against the ghost of whoever sent it', { tag: '@smoke' }, async ({ page }) => {
  await openApp(page, { isAlone: true, path: '/lap/kofi-sent-this' })
  await expect(page.getByRole('heading', { name: 'Kofi did it in' })).toBeVisible()
  await page.getByRole('button', { name: 'Race Kofi' }).click()
  await expect(page).toHaveURL(new RegExp(`/drive/${TODAY}`))
  await expect(page.getByRole('listitem').filter({ hasText: 'Kofi' })).toBeVisible()

  await driveLap(page, ordinary)
  await expect(page.getByText(/^You’re 2nd of 2\. Kofi is/)).toBeVisible()
  await page.getByRole('button', { name: 'Send it to a mate' }).click()
  await expect(page.getByLabel('What do your mates call you?')).toBeVisible()
})

test('going again: a new best says who you passed, and a slower lap changes nothing', async ({ page }) => {
  await openApp(page, { path: `/drive/${TODAY}` })
  await driveLap(page, ordinary)
  await expect(page.getByRole('heading', { name: 'First lap in' })).toBeVisible()
  await driveLap(page, quick)
  await expect(page.getByRole('heading', { name: 'New best' })).toBeVisible()
  await expect(page.getByText(/quicker\. You’ve gone past Leah/)).toBeVisible()
  await driveLap(page, ordinary)
  await expect(page.getByRole('heading', { name: 'Not this time' })).toBeVisible()

  await page.goto('/')
  await expect(page.getByText('Your best of 3 laps')).toBeVisible()
  await expect(page.getByText(lapWords(quick.steps)).first()).toBeVisible()
  expect((await world(page))!.laps).toHaveLength(1)
})

test('a press on either side sets off and steers, and the clock says up or down on your best', async ({ page }) => {
  await openApp(page, { path: `/drive/${TODAY}` })
  await driveLap(page, quick)
  await steerWith(page, ordinary, 1)
  await page.getByRole('button', { name: 'Again', exact: true }).click()
  await expect(page.getByText(/^\d+\.\d\d (?:up|down)$/)).toBeVisible()

  await page.reload()
  const road = (await page.getByRole('img', { name: /^Your car on/ }).boundingBox())!
  await expect(page.getByTestId('clock')).toHaveText('0.000')
  await page.mouse.move(road.x + road.width * 0.8, road.y + road.height * 0.7)
  await page.mouse.down()
  await expect(page.getByTestId('clock')).not.toHaveText('0.000')
  await page.mouse.up()
})

test('pausing stops the clock until you carry on, and leaving the app pauses', async ({ page }) => {
  await openApp(page, { path: `/drive/${TODAY}` })
  await expect(page.getByText('Press a side to go')).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByTestId('clock')).not.toHaveText('0.000')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Paused' })).toBeVisible()
  const stopped = await page.getByTestId('clock').textContent()
  await page.waitForTimeout(400)
  await expect(page.getByTestId('clock')).toHaveText(stopped!)

  await page.getByRole('button', { name: 'Carry on' }).click()
  await expect(page.getByTestId('clock')).not.toHaveText(stopped!)
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(page.getByRole('dialog', { name: 'Paused' })).toBeVisible()
  await page.getByRole('button', { name: 'Home' }).click()
  await expect(page).toHaveURL(/\/$/)
})

test('a lap with no signal is kept on the phone, and sent when there is some', async ({ page, context }) => {
  await openApp(page, { path: `/drive/${TODAY}` })
  await expect(page.getByText('Press a side to go')).toBeVisible()
  await context.setOffline(true)
  await driveLap(page, quick)
  await expect(page.getByText('No signal. It’s kept on your phone, and goes when there is some.')).toBeVisible()
  await expect(page.getByText(lapWords(quick.steps)).first()).toBeVisible()
  expect((await world(page))?.laps ?? []).toEqual([])

  await context.setOffline(false)
  await expect.poll(async () => (await world(page))?.laps.map(lap => lap.steps), { timeout: 15_000 }).toEqual([quick.steps])
})

test('a lap that crosses midnight counts for the day it began, and then there is a new track', async ({ page }) => {
  const midnight = CHRISTMAS_EVE + (5 * 60 + 41.5) * 60_000
  await openApp(page, { at: midnight - 4000, path: `/drive/${TODAY}` })
  await expect(page.getByText('Press a side to go')).toBeVisible()
  await steerWith(page, quick, 3)
  await page.keyboard.press('Space')
  await expect(page.getByText('It’s gone midnight, and it still counts.')).toBeVisible({ timeout: 15_000 })
  await expect.poll(async () => (await world(page))?.laps).toMatchObject([{ track: TODAY, isAfter: false }])

  await page.getByRole('button', { name: 'Drive the new track' }).click()
  await expect(page).toHaveURL(/\/drive\/2026-12-25/)
  await expect(page.getByText('Lap 1 today')).toBeVisible()
})
