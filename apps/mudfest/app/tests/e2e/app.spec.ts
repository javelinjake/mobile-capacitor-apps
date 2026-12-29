import { expect, test } from '@playwright/test'
import { placeOnScreen, settled, skip, withoutGraphics } from './field'

// A test machine draws every pixel by hand, so it is given a quarter as many.
test.use({ deviceScaleFactor: 1 })

test('the field is drawn in 3D, with a picture of everything there is to buy @smoke', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  await expect(page.locator('[data-testid="field-3d"][data-drawn]')).toBeAttached({ timeout: 25_000 })
  await page.evaluate(() => {
    globalThis.__mudfest.play()
    globalThis.__mudfest.book()
  })
  await expect(page.getByTestId('tool-slide').locator('img')).toBeAttached()
  expect(errors).toEqual([])
})

test('a Friday: book, build, pull somebody out, answer a trouble, and come back to Saturday @smoke', async ({ page }) => {
  await withoutGraphics(page)
  await page.goto('/')
  await page.getByRole('button', { name: /Start Friday/ }).click()
  await page.getByRole('button', { name: /Book them/ }).click()

  // Another block of loos, put down with a finger.
  await page.getByTestId('tool-loos').click()
  await settled(page)
  const before = await page.getByTestId('money').textContent()
  const spot = await placeOnScreen(page, 13, 13)
  await page.mouse.click(spot.x, spot.y)
  await expect(page.getByTestId('money')).not.toHaveText(before!)

  // There is a bog in the gateway, so it is not long before somebody is stuck in it.
  await page.getByRole('button', { name: 'Open the gates' }).click()
  await settled(page)
  const stuckAt = await page.evaluate(() => {
    const game = globalThis.__mudfest
    const stuck = () => game.getView().weekend!.people.find(person => person.stuck > 0)
    for (let i = 0; i < 60 && !stuck(); i++)
      game.skip(0.5)
    const { x, y } = stuck()!
    return { x, y }
  })
  await expect(page.getByTestId('line')).toHaveText('Somebody’s stuck. Tap them to pull them out')
  const person = await placeOnScreen(page, stuckAt.x, stuckAt.y)
  await page.mouse.click(person.x, person.y)
  await expect.poll(() => page.evaluate(() => globalThis.__mudfest.getView().weekend!.tally.pulled)).toBeGreaterThan(0)

  // On to the first trouble. Nothing moves until it is answered.
  await skip(page, 180)
  await page.getByTestId('way-0').click()
  await expect(page.getByTestId('pause')).toBeVisible()
  await expect(page.getByTestId('way-0')).toBeHidden()

  // And to the end of the day, whatever else turns up.
  await page.evaluate(() => {
    const game = globalThis.__mudfest
    for (let i = 0; i < 20 && game.getView().place === 'live'; i++) {
      if (game.getView().weekend!.asking >= 0)
        game.answer(0)
      game.skip(60)
    }
  })
  await expect(page.getByRole('heading', { name: 'Friday’s done' })).toBeVisible()
  await page.getByRole('button', { name: /On to Saturday/ }).click()
  await expect(page.getByRole('heading', { name: 'Saturday’s bands' })).toBeVisible()

  await page.reload()
  await page.getByRole('button', { name: /Carry on with Saturday/ }).click()
  await expect(page.getByRole('heading', { name: 'Saturday’s bands' })).toBeVisible()
})
