import { expect, test } from '@playwright/test'
import { player } from './game'

test('the gate handle: look, print, turn the phone, fit it and walk out @smoke', async ({ page }) => {
  // Half a minute is the usual limit. A real walk to the gate and back takes half of that on a fast machine.
  test.setTimeout(60_000)

  // 1. Set up: the first morning, held upright, with Bex heard out
  const { main, holdUntil, step, face, pressA, listen, turn } = player(page)
  await page.goto('/')
  await expect(main).toHaveAttribute('data-shape', 'upright')
  await expect(page.locator('canvas')).toBeVisible()
  await listen()

  // 2. Do one thing: play the job. First out of the front door and down the path to the gate.
  await holdUntil('down', '13,10')
  await pressA('Look at the gate')
  await listen()

  // Back in, to the printer.
  await holdUntil('up', '5,0')
  await step('down', '5,1')
  await step('right', '6,1')
  await step('right', '7,1')
  await face('up', 'Use the printer')
  await pressA()
  await page.getByText('Sun and weather').click()
  await page.getByRole('button', { name: 'Print it' }).click()
  await listen()

  // Sit on the bed until it beeps.
  await holdUntil('left', '2,1')
  await pressA('Sit on the bed')
  await listen()
  await expect(page.getByTestId('printer')).toHaveText('Ready')
  await listen()

  // Turn the phone. The same game carries on, with the see-through buttons.
  await turn()
  await expect(page.getByTestId('printer')).toHaveText('Ready')
  await expect(main).toHaveAttribute('data-at', '2,1')
  for (const x of [3, 4, 5, 6, 7])
    await step('right', `${x},1`)
  await face('up', 'Pick it up')
  await pressA()
  await listen()
  await step('left', '6,1')
  await step('left', '5,1')
  await holdUntil('down', '13,10')
  await pressA('Fit the handle')
  await listen()

  // 3. Check: the gate was in the way, and now it is not
  await holdUntil('down', '13,15')
})
