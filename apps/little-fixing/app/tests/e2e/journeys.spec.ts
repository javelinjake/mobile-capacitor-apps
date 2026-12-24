import type { Locator, Page } from '@playwright/test'
import { expect, test } from '@playwright/test'
import { player } from './game'

test('turning the phone keeps the speech and lets go of a held arrow', async ({ page }) => {
  // 1. Set up: Bex is talking, upright, and still is when the phone is turned
  const { main, speech, listen, turn } = player(page)
  await page.goto('/')
  await expect(speech).toContainText('Morning!')
  await turn()
  await expect(speech).toContainText('Morning!')
  await listen()

  // 2. Do one thing: turn it back with an arrow held down
  await page.getByRole('button', { name: 'Walk left' }).hover()
  await page.mouse.down()
  await expect(main).toHaveAttribute('data-facing', 'left')
  await turn()
  // 3. Check: you finish the tile you were on, and then stand still, though the mouse is still down
  await page.waitForTimeout(400)
  const at = await main.getAttribute('data-at')
  await page.waitForTimeout(600)
  await expect(main).toHaveAttribute('data-at', at!)
  await page.mouse.up()
})

test('each way up keeps its own way of walking', async ({ page }) => {
  // 1. Set up: a joystick, chosen sideways
  const { main, listen, turn } = player(page)
  await page.goto('/')
  await listen()
  await turn()
  await page.getByRole('button', { name: 'Controls' }).click()
  await page.getByText('Joystick').click()
  await page.getByRole('button', { name: 'Done' }).click()

  // 2. Do one thing: lean it to the left, and hold it there until the wall stops you
  const stick = (await page.getByTestId('joystick').boundingBox())!
  await page.mouse.move(stick.x + stick.width / 2, stick.y + stick.height / 2)
  await page.mouse.down()
  await page.mouse.move(stick.x + stick.width / 2 - 40, stick.y + stick.height / 2 + 5, { steps: 4 })
  await expect(main).toHaveAttribute('data-at', '0,5')
  await page.mouse.up()

  // 3. Check: still arrows upright, and still a joystick sideways after the app has been closed
  await turn()
  await expect(page.getByRole('button', { name: 'Walk up' })).toBeVisible()
  await page.reload()
  await listen()
  await turn()
  await expect(page.getByTestId('joystick')).toBeVisible()
})

test('tapping is enough: tap Bex, and you walk over and talk', async ({ page }) => {
  // 1. Set up: no arrows and no joystick, chosen on the Controls page
  const { main, speech, listen } = player(page)
  await page.goto('/')
  await listen()
  await page.getByRole('button', { name: 'Controls' }).click()
  await page.getByText('Just tap').click()
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('button', { name: 'Walk up' })).toBeHidden()

  // 2. Do one thing: tap Bex, who stands two tiles right of you and one up
  const village = page.getByTestId('village')
  const { tile, x, y } = await village.evaluate((element) => {
    const canvas = element.querySelector('canvas')!
    const scale = canvas.getBoundingClientRect().width / canvas.width
    // The room is 11 tiles across and centred when it is narrower than the screen; you start on 5,5 in its middle.
    return { tile: 16 * scale, x: element.clientWidth / 2, y: element.clientHeight / 2 }
  })
  await village.click({ position: { x: x + 2 * tile, y: y - tile } })

  // 3. Check: she is talking, and you are beside her
  await expect(speech).toContainText('Bex')
  await expect(main).toHaveAttribute('data-at', /^(6,4|7,5)$/)
})

test('sideways, the plastics open beside you, and two thumbs can use the page', async ({ page }) => {
  // 1. Set up: the gate measured, the phone on its side, and one step to go to the printer
  const { main, holdUntil, step, face, pressA, listen, turn } = player(page)
  await page.goto('/')
  await listen()
  await turn()
  await holdUntil('down', '13,10')
  await pressA('Look at the gate')
  await listen()
  await holdUntil('up', '5,0')
  await step('down', '5,1')
  await step('right', '6,1')
  await step('right', '7,1')
  await face('up', 'Use the printer')

  // 2. Do one thing: open the page
  await pressA()
  const plastics = page.getByRole('dialog', { name: 'Gate handle' })

  // 3. Check: it covers the right side only, all five are in sight, and nothing is left half under it
  const width = page.viewportSize()!.width
  const box = (await plastics.boundingBox())!
  expect(box.x).toBeGreaterThan(width * 0.3)
  expect(box.x + box.width).toBeCloseTo(width, 0)
  for (const plastic of ['PLA', 'PETG', 'TPU', 'ASA', 'Nylon'])
    await expect(plastics.getByText(plastic, { exact: false }).first()).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('button', { name: 'Walk up' })).toBeHidden()

  // The second thumb of two gets no click from the browser, so the page makes its own.
  await secondThumb(page, plastics.getByText('Sun and weather'))
  await secondThumb(page, plastics.getByRole('button', { name: 'Print it' }))
  await expect(page.getByTestId('speech')).toContainText('in ASA')
  await expect(main).toHaveAttribute('data-at', '7,1')
})

/** Presses something with one finger while another is already down on the village. */
async function secondThumb(page: Page, button: Locator) {
  const { x, y, width, height } = (await button.boundingBox())!
  const first = { x: 20, y: page.viewportSize()!.height / 2, id: 1 }
  const second = { x: x + width / 2, y: y + height / 2, id: 2 }
  const phone = await page.context().newCDPSession(page)
  await phone.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [first] })
  await phone.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [first, second] })
  await phone.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [first] })
  await phone.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await phone.detach()
}
