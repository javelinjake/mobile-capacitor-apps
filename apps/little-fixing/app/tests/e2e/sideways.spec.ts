import { expect, test } from '@playwright/test'
import { player } from './game'

test('with "Just tap" on a small phone, the ground beside A and B is still somewhere to walk to', async ({ page }) => {
  // 1. Set up: sideways in your room, with no arrows, and a place on the floor to the left of A and under B
  await page.setViewportSize({ width: 667, height: 375 })
  await page.addInitScript(() => localStorage.setItem('lf-prefs', JSON.stringify({ sideways: { walk: 'tap', size: 'medium' } })))
  const { main, start } = player(page)
  await start()
  const a = (await page.getByRole('button', { name: /^A(?::|$)/ }).boundingBox())!
  await expect(main).toHaveAttribute('data-at', '5,5')

  // 2. Do one thing: tap it
  await page.mouse.click(a.x - 85, a.y + 20)

  // 3. Check: you went there
  await expect(main).toHaveAttribute('data-at', '9,8')
})

test('in half of a split screen, a picture that will not start can still be tried again', async ({ page }) => {
  // 1. Set up: the top half of a phone, where the ground kept round the buttons meets in the middle, and no picture
  await page.setViewportSize({ width: 360, height: 386 })
  await page.route('**/world/world*', route => route.abort())
  await page.goto('/')
  await page.getByRole('button', { name: 'Start' }).click()
  const again = page.getByRole('button', { name: 'Try again' })
  await expect(again).toBeVisible()
  await page.unroute('**/world/world*')
  await player(page).listen()

  // 2. Do one thing: press "Try again"
  await again.click()

  // 3. Check: it was the button that heard it
  await expect(page.getByText('The picture won’t start.')).toBeHidden()
})
