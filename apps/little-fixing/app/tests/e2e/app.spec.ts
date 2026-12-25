import { expect, test } from '@playwright/test'
import { player } from './game'

test('the gate handle: measure, print, turn the phone, fit it and walk out @smoke', async ({ page }) => {
  // Half a minute is the usual limit. Two real walks to the gate take most of that on a fast machine.
  test.setTimeout(90_000)

  // 1. Set up: the first morning, held upright, with Bex heard out
  const { main, start, holdUntil, step, face, pressA, listen, measureTheGate, turn } = player(page)
  await start()
  await expect(main).toHaveAttribute('data-shape', 'upright')
  await expect(page.locator('canvas')).toBeVisible()

  // 2. Do one thing: play the job. Downstairs, out to the gate, and back up to the printer.
  await measureTheGate()
  await pressA()
  await page.getByText('Sun and weather').click()
  await page.getByRole('button', { name: 'Print it' }).click()
  await listen()

  // Sit on the bed until it beeps.
  await holdUntil('left', 'bedroom', '2,1')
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
  await holdUntil('down', 'garden', '13,10')
  await pressA('Fit the handle')
  await listen()

  // 3. Check: the gate was in the way, and now it is not
  await holdUntil('down', 'garden', '13,15')
})
