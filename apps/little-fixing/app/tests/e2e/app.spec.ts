import { expect, test } from '@playwright/test'
import { player } from './game'

test('the gate handle: look, print, turn the phone, fit it and walk out @smoke', async ({ page }) => {
  const { main, holdUntil, step, face, pressA, listen, turn } = player(page)
  await page.goto('/')
  await expect(main).toHaveAttribute('data-shape', 'upright')
  await expect(page.locator('canvas')).toBeVisible()
  await listen()

  // Out of the front door and down the path to the gate.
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
  await page.getByText('Outdoors in sun and weather').click()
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

  // The gate was in the way. Now it is not.
  await holdUntil('down', '13,15')
})
