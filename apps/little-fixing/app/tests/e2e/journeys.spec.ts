import { expect, test } from '@playwright/test'
import { player } from './game'

test('turning the phone keeps the speech and lets go of a held arrow', async ({ page }) => {
  const { main, speech, listen, turn } = player(page)
  await page.goto('/')
  await expect(speech).toContainText('Morning!')
  await turn()
  await expect(speech).toContainText('Morning!')
  await listen()

  await page.getByRole('button', { name: 'Walk left' }).hover()
  await page.mouse.down()
  await expect(main).toHaveAttribute('data-facing', 'left')
  await turn()
  // It finishes the tile it was on. After that it stands still, though the mouse is still down.
  await page.waitForTimeout(400)
  const at = await main.getAttribute('data-at')
  await page.waitForTimeout(600)
  await expect(main).toHaveAttribute('data-at', at!)
  await page.mouse.up()
})

test('each way up keeps its own way of walking', async ({ page }) => {
  const { main, listen, turn } = player(page)
  await page.goto('/')
  await listen()
  await turn()
  await page.getByRole('button', { name: 'Controls' }).click()
  await page.getByText('Joystick').click()
  await page.getByRole('button', { name: 'Done' }).click()

  // Lean it to the left, and hold it there: the bed stops you.
  const stick = (await page.getByTestId('joystick').boundingBox())!
  await page.mouse.move(stick.x + stick.width / 2, stick.y + stick.height / 2)
  await page.mouse.down()
  await page.mouse.move(stick.x + stick.width / 2 - 40, stick.y + stick.height / 2 + 5, { steps: 4 })
  await expect(main).toHaveAttribute('data-at', '0,5')
  await page.mouse.up()

  await turn()
  await expect(page.getByRole('button', { name: 'Walk up' })).toBeVisible()
  await page.reload()
  await listen()
  await turn()
  await expect(page.getByTestId('joystick')).toBeVisible()
})

test('tapping is enough: tap Bex, and you walk over and talk', async ({ page }) => {
  const { main, speech, listen } = player(page)
  await page.goto('/')
  await listen()
  await page.getByRole('button', { name: 'Controls' }).click()
  await page.getByText('Just tap').click()
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('button', { name: 'Walk up' })).toBeHidden()

  // Bex stands two tiles right of you and one up.
  const village = page.getByTestId('village')
  const { tile, x, y } = await village.evaluate((element) => {
    const canvas = element.querySelector('canvas')!
    const scale = canvas.getBoundingClientRect().width / canvas.width
    // The room is 11 tiles across and centred when it is narrower than the screen; you start on 5,5 in its middle.
    return { tile: 16 * scale, x: element.clientWidth / 2, y: element.clientHeight / 2 }
  })
  await village.click({ position: { x: x + 2 * tile, y: y - tile } })
  await expect(speech).toContainText('Bex')
  await expect(main).toHaveAttribute('data-at', /^(6,4|7,5)$/)
})
