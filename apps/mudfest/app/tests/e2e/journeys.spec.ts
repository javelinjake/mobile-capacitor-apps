import { expect, test } from '@playwright/test'
import { openTheGates, placeOnScreen, withoutGraphics } from './field'

// A test machine has no graphics card and draws every pixel by hand, so it is given a quarter as many.
test.use({ deviceScaleFactor: 1 })

test.describe.configure({ timeout: 90_000 })

test('a line drawn through the mud sends the tractor along it, into the hedge', async ({ page }) => {
  await openTheGates(page)
  const from = await placeOnScreen(page, 11, 17.8)
  const to = await placeOnScreen(page, 0.3, 17.8)
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move((from.x + to.x) / 2, from.y, { steps: 6 })
  await page.mouse.move(to.x, to.y, { steps: 6 })
  await page.mouse.up()
  const shifted = await page.evaluate(() => {
    const game = globalThis.__mudfest
    // Until it has driven the whole line.
    for (let i = 0; i < 40 && game.getView().weekend!.tractor.path.length > 0; i++)
      game.skip(1)
    return game.getView().weekend!.tally.shifted
  })
  expect(shifted).toBeGreaterThan(1)
})

test('two fingers look closer without drawing a line', async ({ page }) => {
  await openTheGates(page)
  const before = await placeOnScreen(page, 14, 10)
  await page.getByTestId('field').evaluate((field) => {
    // Made-up fingers cannot be captured the way real ones are.
    field.setPointerCapture = () => {}
    const finger = (type: string, pointerId: number, clientX: number, clientY: number) =>
      field.dispatchEvent(new PointerEvent(type, { pointerId, clientX, clientY, bubbles: true, pointerType: 'touch' }))
    finger('pointerdown', 1, 180, 400)
    finger('pointerdown', 2, 220, 400)
    for (let by = 10; by <= 80; by += 10)
      finger('pointermove', 2, 220 + by, 400)
    finger('pointerup', 1, 180, 400)
    finger('pointerup', 2, 300, 400)
  })
  await expect.poll(async () => (await placeOnScreen(page, 14, 10)).x - before.x).toBeGreaterThan(60)
  expect(await page.evaluate(() => globalThis.__mudfest.getView().weekend!.tractor.path.length)).toBe(0)
})

test('Settings opens over a running day, which waits, and Carry on goes on', async ({ page }) => {
  await withoutGraphics(page)
  await openTheGates(page)
  await page.getByRole('button', { name: 'Settings' }).click()
  await expect(page.getByRole('switch', { name: /Stop for every sign/ })).toBeVisible()
  const clock = () => page.evaluate(() => globalThis.__mudfest.getView().weekend!.t)
  const stopped = await clock()
  await page.waitForTimeout(700)
  expect(await clock()).toBe(stopped)
  await page.goBack()
  await expect.poll(clock).toBeGreaterThan(stopped)
  await page.getByTestId('pause').click()
  await page.getByTestId('carry-on').click()
  await expect(page.getByTestId('pause')).toBeVisible()
})

test('starting again asks first, and then forgets everything', async ({ page }) => {
  await withoutGraphics(page)
  await openTheGates(page)
  await page.getByRole('button', { name: 'Home' }).click()
  await expect(page.getByRole('button', { name: /Carry on with Friday/ })).toBeVisible()
  await page.getByRole('link', { name: 'Settings' }).click()
  await page.getByRole('button', { name: /Start again/ }).click()
  await page.getByRole('button', { name: 'Delete and start again' }).click()
  await page.goBack()
  await expect(page.getByRole('button', { name: /Start Friday/ })).toBeVisible()
})

test('a phone that cannot draw in 3D gets a flat field that still works', async ({ page }) => {
  await withoutGraphics(page)
  await openTheGates(page)
  await expect(page.getByTestId('field-flat')).toBeVisible()
  const place = await placeOnScreen(page, 7, 18)
  await page.mouse.click(place.x, place.y)
  await expect(page.getByTestId('line')).toBeVisible()
})
