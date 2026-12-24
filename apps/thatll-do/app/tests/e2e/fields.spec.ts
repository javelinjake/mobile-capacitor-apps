import { expect, test } from '@playwright/test'
import { bringHome, openGame, readSave, setOff, upTo } from './player'

// The spec's own test: run straight up the field, call it a day, and Home has the right number. Holding the arrow alone
// takes ten seconds or more to get one home, so nine of them are put through the gate.
test('the first field, from the first step to the count on Home @smoke', async ({ page }) => {
  await openGame(page)
  await page.getByRole('button', { name: 'Field 1:' }).click()
  await expect(page.getByText('Drag anywhere to run.')).toBeVisible()

  await setOff(page)
  await bringHome(page, { out: 1 })
  await page.getByRole('button', { name: 'That’ll do' }).click()
  await expect(page.getByRole('heading', { name: 'Nearly all home' })).toBeVisible()
  await expect(page.getByText('One got left out overnight, so you’re down to')).toBeVisible()

  const { flock } = await readSave(page)
  expect(flock).toBe(9)
  await page.getByRole('button', { name: 'Home' }).click()
  await expect(page.getByText(/^9$/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Field 2:' })).toBeVisible()
})

test('a finger drags the dog, and letting go stops it', async ({ page }) => {
  await openGame(page, upTo(2, 10))
  await page.goto('/field/2')
  const dogAt = () => page.evaluate(() => {
    const { dog } = (globalThis as unknown as { __thatllDoPlaytestFlock: { dog: { x: number, y: number } } }).__thatllDoPlaytestFlock
    return { x: dog.x, y: dog.y }
  })
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => '__thatllDoPlaytestFlock' in globalThis)).toBe(true)
  const start = await dogAt()
  // Down on the white panel, which counts as anywhere.
  const { width, height } = page.viewportSize()!
  await page.mouse.move(width / 2, height - 60)
  await page.mouse.down()
  await page.mouse.move(width / 2, height - 140, { steps: 4 })
  await expect.poll(async () => (await dogAt()).y).toBeLessThan(start.y - 40)
  await page.mouse.up()
  await page.waitForTimeout(400)
  const stopped = await dogAt()
  await page.waitForTimeout(300)
  expect(Math.abs((await dogAt()).y - stopped.y)).toBeLessThan(2)
})

test('everybody home in half the time is three stars, and lambs', async ({ page }) => {
  await openGame(page, upTo(12, 172))
  await page.getByRole('button', { name: 'Field 12: Long Meadow' }).click()
  await setOff(page)
  await bringHome(page, { out: 0, seconds: 38 })

  await expect(page.getByRole('heading', { name: 'All home' })).toBeVisible()
  await expect(page.getByRole('img', { name: '3 of 3 stars' })).toBeVisible()
  await expect(page.getByText('184 sheep in 38 seconds.')).toBeVisible()
  await expect(page.getByText('Four lambs were born. You’ve got 188 sheep now.')).toBeVisible()
  await page.getByRole('button', { name: 'Next field' }).click()
  await expect(page).toHaveURL(/\/field\/13$/)
  await expect(page.getByText('0 of ')).toBeVisible()
})

test('too many left out is not a pass, and costs nobody', async ({ page }) => {
  await openGame(page, upTo(5, 40))
  await page.goto('/field/5')
  await setOff(page)
  await bringHome(page, { out: 20 })
  await page.getByRole('button', { name: 'That’ll do' }).click()
  await expect(page.getByRole('heading', { name: 'Too many left out' })).toBeVisible()
  await page.getByRole('button', { name: 'Again' }).click()
  await expect(page.getByText('0 of ')).toBeVisible()
  expect((await readSave(page)).fields[5]).toBeUndefined()
})

test('dusk ends a field, and No dusk never does', async ({ page }) => {
  await openGame(page, upTo(2, 10))
  await page.goto('/field/2')
  await setOff(page)
  await bringHome(page, { out: 1, seconds: 59.5 })
  await expect(page.getByRole('heading', { name: 'Nearly all home' })).toBeVisible()

  await page.goto('/settings')
  await page.getByRole('switch', { name: 'No dusk' }).check()
  await page.goto('/field/3')
  await setOff(page)
  await expect(page.getByText('Time left')).toBeHidden()
  await bringHome(page, { out: 1, seconds: 900 })
  await expect(page.getByText('One still out.')).toBeVisible()
  await page.waitForTimeout(300)
  await expect(page.getByRole('button', { name: 'That’ll do' })).toBeVisible()
})

test('a shut field sends you back to the list', async ({ page }) => {
  await openGame(page)
  await page.goto('/field/9')
  await expect(page).toHaveURL(/\/fields$/)
  await expect(page.getByRole('button', { name: 'Field 9' })).toBeDisabled()
})

test('pausing stops the clock and says how it is going', async ({ page }) => {
  await openGame(page, upTo(12, 172))
  await page.goto('/field/12')
  await setOff(page)
  await bringHome(page, { out: 3, seconds: 90.5 })
  await expect(page.getByText('181 of 184')).toBeVisible()
  await page.keyboard.press('Escape')
  const sheet = page.getByRole('dialog', { name: 'Paused' })
  await expect(sheet.getByText('181 of 184 home, 3 still out. 30 seconds until dusk.')).toBeVisible()
  await page.waitForTimeout(1500)
  await expect(sheet.getByText('30 seconds until dusk.')).toBeVisible()
  await sheet.getByRole('button', { name: 'Carry on' }).click()
  await expect(sheet).toBeHidden()
  await expect(page.getByText('3 still out. Fetch them, or call it a day?')).toBeVisible()
})
