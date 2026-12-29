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
  await page.getByRole('button', { name: 'Get up' }).click()
  const again = page.getByRole('button', { name: 'Try again' })
  await expect(again).toBeVisible()
  await page.unroute('**/world/world*')
  await player(page).listen()

  // 2. Do one thing: press "Try again"
  await again.click()

  // 3. Check: it was the button that heard it
  await expect(page.getByText('The picture won’t start.')).toBeHidden()
})

for (const [width, height] of [[844, 390], [740, 360]] as const) {
  test(`a thumb that misses an arrow, or slides off one, never sends you off across the village at ${width} by ${height}`, async ({ page }) => {
    // 1. Set up: sideways in your room, with the arrows where they begin
    await page.setViewportSize({ width, height })
    const { main, start } = player(page)
    await start()
    const up = (await page.getByRole('button', { name: 'Walk up' }).boundingBox())!
    const left = (await page.getByRole('button', { name: 'Walk left' }).boundingBox())!
    const right = (await page.getByRole('button', { name: 'Walk right' }).boundingBox())!
    const stood = await main.getAttribute('data-at')

    // 2. Do one thing: tap in the gaps all round them, and hold one while the thumb slides away into the picture
    const gaps = [{ x: 4, y: left.y + 20 }, { x: 4, y: height - 4 }, { x: up.x, y: up.y - 28 }, { x: right.x + right.width + 28, y: right.y + 20 }]
    for (const { x, y } of gaps)
      await page.touchscreen.tap(x, y)
    const afterTheGaps = await main.getAttribute('data-at')
    await page.mouse.move(up.x + 20, up.y + 20)
    await page.mouse.down()
    await page.mouse.move(width / 2, height / 2)
    await page.mouse.move(width / 2, 60)
    await page.mouse.up()
    await page.waitForTimeout(500)
    const whereItStopped = await main.getAttribute('data-at')
    await page.waitForTimeout(1000)

    // 3. Check: nobody moved for the gaps, and you stopped when the thumb lifted
    expect(afterTheGaps).toBe(stood)
    await expect(main).toHaveAttribute('data-at', whereItStopped!)
  })
}
