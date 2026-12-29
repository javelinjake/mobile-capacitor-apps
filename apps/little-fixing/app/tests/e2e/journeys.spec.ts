import type { Locator, Page } from '@playwright/test'
import { expect, test } from '@playwright/test'
import { player } from './game'

interface Box { x: number, y: number, width: number, height: number }

test('turning the phone keeps the speech and lets go of a held arrow', async ({ page }) => {
  // 1. Set up: Bex is talking, upright, and still is when the phone is turned
  const { main, speech, listen, turn } = player(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Start' }).click()
  await page.getByRole('button', { name: 'Get up' }).click()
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
  const { main, start, turn } = player(page)
  await start()
  await turn()
  await page.getByRole('button', { name: 'Controls' }).click()
  await page.getByText('Joystick').click()
  await page.getByRole('button', { name: 'Done' }).click()

  // 2. Do one thing: lean it to the left, and hold it there until the wall stops you
  const stick = (await page.getByTestId('joystick').boundingBox())!
  await page.mouse.move(stick.x + stick.width / 2, stick.y + stick.height / 2)
  await page.mouse.down()
  await page.mouse.move(stick.x + stick.width / 2 - 40, stick.y + stick.height / 2 + 5, { steps: 4 })
  await expect(main).toHaveAttribute('data-at', '2,5')
  await page.mouse.up()

  // 3. Check: still arrows upright, and still a joystick sideways after the app has been closed
  await turn()
  await expect(page.getByRole('button', { name: 'Walk up' })).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Carry on: Mon, May' }).click()
  await turn()
  await expect(page.getByTestId('joystick')).toBeVisible()
})

test('tapping is enough: tap Bex, and you walk over and talk', async ({ page }) => {
  // 1. Set up: no arrows and no joystick, chosen on the Controls page
  const { main, speech, start } = player(page)
  await start()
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

for (const way of ['upright', 'sideways']) {
  test(`${way}, all five plastics are in sight at once`, async ({ page }) => {
    // 1. Set up: at the printer, with the gate measured
    const phone = player(page)
    await phone.start()
    if (way === 'sideways')
      await phone.turn()
    await phone.measureTheGate()

    // 2. Do one thing: open the page
    await phone.pressA()
    const plastics = page.getByRole('dialog', { name: 'Gate handle' })

    // 3. Check: each one is there from top to bottom, with nothing to scroll to
    for (const plastic of ['PLA', 'PETG', 'TPU', 'ASA', 'Nylon'])
      await expect(plastics.locator('label').filter({ hasText: plastic })).toBeInViewport({ ratio: 1 })
    if (way === 'upright')
      return
    // Sideways it leaves the left side for you, and nothing is half under it.
    const width = page.viewportSize()!.width
    const edges = async () => {
      const box = (await plastics.boundingBox())!
      return { left: box.x, right: Math.round(box.x + box.width) }
    }
    // It grows into place as it opens.
    await expect.poll(async () => (await edges()).right).toBe(width)
    expect((await edges()).left).toBeGreaterThan(width * 0.3)
    await expect(page.getByRole('button', { name: 'Walk up' })).toBeHidden()
  })
}

test('closing the app loses nothing: same day, same tile, same job', async ({ page }) => {
  // 1. Set up: downstairs, on your way to measure the gate
  const { main, start, holdUntil } = player(page)
  await start()
  await holdUntil('down', 'garden', '13,10')
  await expect(page.getByTestId('action')).toContainText('Measure the gate')

  // 2. Do one thing: close the app and open it again
  await page.reload()
  await page.getByRole('button', { name: 'Carry on: Mon, May' }).click()

  // 3. Check: at the gate, with the same thing to do
  await expect(main).toHaveAttribute('data-room', 'garden')
  await expect(main).toHaveAttribute('data-at', '13,10')
  await expect(page.getByTestId('action')).toContainText('Measure the gate')
})

test('it all works with no signal', async ({ page, context }) => {
  // 1. Set up: the game is open, with the village drawn, and then the signal goes
  const { start, measureTheGate } = player(page)
  await start()
  await expect(page.locator('canvas')).toBeVisible()
  await context.setOffline(true)

  // 2. Do one thing: go through three rooms and a page that has not been opened before
  await measureTheGate()

  // 3. Check: at the printer, ready to print
  await expect(page.getByTestId('action')).toContainText('Use the printer')
})

test('two thumbs can use a page at the same time', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium lets a test put two fingers down.')

  // 1. Set up: the plastics are open, sideways
  const { start, turn, measureTheGate, pressA } = player(page)
  await start()
  await turn()
  await measureTheGate()
  await pressA()
  const plastics = page.getByRole('dialog', { name: 'Gate handle' })

  // 2. Do one thing: choose one and print it, with another finger resting on the village
  await secondThumb(page, plastics.getByText('Sun and weather'))
  await secondThumb(page, plastics.getByRole('button', { name: 'Print it' }))

  // 3. Check: it is printing in that one
  await expect(page.getByTestId('speech')).toContainText('in ASA')
})

test('a thumb can start in the middle of the arrows, and slide out onto one', async ({ page }) => {
  // 1. Set up: sideways, where the village is right behind them
  const { main, start, turn } = player(page)
  await start()
  await turn()
  const up = (await page.getByRole('button', { name: 'Walk up' }).boundingBox())!
  const left = (await page.getByRole('button', { name: 'Walk left' }).boundingBox())!
  const middle = { x: up.x + up.width / 2, y: left.y + left.height / 2 }

  // 2. Do one thing: come down in the middle, wait, and slide left
  await page.mouse.move(middle.x, middle.y)
  await page.mouse.down()
  await page.waitForTimeout(500)
  const resting = await main.getAttribute('data-at')
  await page.mouse.move(left.x + left.width / 2, middle.y, { steps: 3 })

  // 3. Check: nothing walked until it slid, and then left
  expect(resting).toBe('5,5')
  await expect(main).toHaveAttribute('data-facing', 'left')
  await page.mouse.up()
})

test('sideways, a thumb that just misses the buttons never sends you off across the village', async ({ page }) => {
  // 1. Set up: sideways in the middle of your room, and somewhere near each set of buttons
  const { main, start, turn } = player(page)
  await start()
  await turn()
  const [up, right, down, a, b] = await Promise.all(['Walk up', 'Walk right', 'Walk down', /^A(?::|$)/, /^B:/]
    .map(async name => (await page.getByRole('button', { name }).boundingBox())!)) as [Box, Box, Box, Box, Box]
  const near = [
    [right.x + right.width + 28, right.y + right.height / 2],
    [up.x + up.width / 2, up.y - 28],
    [down.x - 100, down.y + down.height + 10],
    [b.x - 28, b.y + b.height / 2],
    [a.x + a.width / 2, a.y - 28],
    [a.x - 28, a.y + a.height],
  ] as const

  // 2. Do one thing: tap each of them, and give a walk time to start
  for (const [x, y] of near)
    await page.mouse.click(x, y)
  await page.waitForTimeout(500)
  const after = await main.getAttribute('data-at')

  // 3. Check: you have not moved, and one that lands nearer to an arrow counts as that arrow: one step
  expect(after).toBe('5,5')
  await page.mouse.click(right.x + right.width + 10, right.y + right.height / 2)
  await expect(main).toHaveAttribute('data-at', '6,5')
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
