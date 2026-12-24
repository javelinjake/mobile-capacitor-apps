import { expect, test } from '@playwright/test'
import { chair, drag, middleOf, openGame, openToday, seat, standing, TODAYS_WEDDING } from './player'

const clue = (words: string) => ({ name: new RegExp(words) })

// Red as soon as it goes wrong, and gone as soon as it is put right.
test('a clash shows at once, and undo clears it', async ({ page }) => {
  await openToday(page)
  await seat(page, 'keith', 4)
  await seat(page, 'jean', 5)
  const keithAndJean = page.getByRole('button', clue('Keith can’t sit next to Auntie Jean'))
  await expect(keithAndJean).toHaveAttribute('data-state', 'no')

  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(keithAndJean).toHaveAttribute('data-state', 'not yet')
  await expect(standing(page, 'jean')).toBeVisible()
})

// Picking somebody up points at what they want.
test('picking a guest up outlines their clues', async ({ page }) => {
  await openToday(page)
  await standing(page, 'nan').click()
  await expect(page.getByText('Nan’s picked up. Two clues are outlined.')).toBeVisible()
  await expect(page.locator('[data-outlined="true"]')).toHaveCount(2)
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-outlined="true"]')).toHaveCount(0)
})

// Every way to move somebody by finger: onto a chair, onto somebody else, and off the table.
test('guests can be dragged to a chair, swapped, and dragged back', async ({ page }) => {
  await openToday(page)
  await drag(page, await middleOf(page, '[data-guest="keith"]'), await middleOf(page, '[data-chair="4"]'))
  await expect(chair(page, 4)).toHaveAccessibleName(/Keith/)
  await seat(page, 'jean', 6)

  await drag(page, await middleOf(page, '[data-chair="4"]'), await middleOf(page, '[data-chair="6"]'))
  await expect(chair(page, 6)).toHaveAccessibleName(/Keith/)
  await expect(chair(page, 4)).toHaveAccessibleName(/Jean/)

  await drag(page, await middleOf(page, '[data-chair="6"]'), await middleOf(page, '[aria-label="Guests standing"]'))
  await expect(standing(page, 'keith')).toBeVisible()
})

// A mouse can leave the guest behind between one move and the next. The guest still has to come along.
test('a guest can be flicked to a chair in one quick move', async ({ page }) => {
  await openToday(page)
  const [from, to] = [await middleOf(page, '[data-guest="keith"]'), await middleOf(page, '[data-chair="4"]')]
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(to.x, to.y)
  await page.mouse.up()
  await expect(chair(page, 4)).toHaveAccessibleName(/Keith/)
})

// Everything a drag does has a button too.
test('a seated guest can be stood up with a button', async ({ page }) => {
  await openToday(page)
  await seat(page, 'keith', 4)
  await chair(page, 4).click()
  await page.getByRole('button', { name: 'Stand up' }).click()
  await expect(standing(page, 'keith')).toBeVisible()
})

// Pencil marks are notes. They never seat anybody.
test('an empty chair can have up to three guests pencilled in', async ({ page }) => {
  await openToday(page)
  await chair(page, 3).click()
  const sheet = page.getByRole('dialog', { name: 'Who might sit here?' })
  for (const name of ['Keith', 'Mo', 'Dev'])
    await sheet.getByRole('button', { name }).click()
  await expect(sheet.getByRole('button', { name: 'Sofia' })).toBeDisabled()
  await sheet.getByRole('button', { name: 'Done' }).click()
  await expect(chair(page, 3)).toHaveAccessibleName(/Keith, Mo and Dev/)
  await expect(standing(page, 'keith')).toBeVisible()
})

// Nan gives one hint for nothing, and lights up the chairs she means.
test('the first hint is free and the next one is not', async ({ page }) => {
  await openToday(page)
  await page.getByRole('button', { name: 'Ask Nan for a hint' }).click()
  const hint = page.getByRole('region', { name: 'A hint from Nan' })
  const first = await hint.getByRole('heading').textContent()
  await hint.getByRole('button', { name: 'Another hint, after an ad' }).click()
  await expect(hint.getByRole('heading')).not.toHaveText(first!)
  await hint.getByRole('button', { name: 'Got it, Nan' }).click()
  await expect(hint).toBeHidden()
})

// Some people would rather not be told as they go.
test('with clashes hidden, nothing is given away until the table is checked', async ({ page }) => {
  await openGame(page, { skippedIntro: true })
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('switch', { name: 'Show clashes straight away' }).uncheck()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Seat them' }).click()

  // In the order they are standing, which is not the answer.
  for (const [index, person] of TODAYS_WEDDING.guests.entries())
    await seat(page, person, index + 2)
  await expect(page.locator('[data-state="no"]')).toHaveCount(0)

  await page.getByRole('button', { name: 'Check the table' }).click()
  await expect(page.locator('[data-state="no"]').first()).toBeVisible()
})

// Half a table is worth keeping.
test('a wedding put down half way is picked up where it was left', async ({ page }) => {
  await openToday(page)
  await seat(page, 'keith', 4)
  await page.getByRole('button', { name: 'Back' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Carry on' }).click()
  await expect(chair(page, 4)).toHaveAccessibleName(/Keith/)
  await expect(standing(page, 'keith')).toBeHidden()
})

// Somebody using a keyboard or a screen reader plays the same game.
test('a wedding can be finished with a keyboard alone', async ({ page }) => {
  await openToday(page)
  for (const [number, person] of TODAYS_WEDDING.answer.entries()) {
    if (TODAYS_WEDDING.couple.includes(person))
      continue
    await standing(page, person).press('Enter')
    await chair(page, number).press('Enter')
  }
  await expect(page.getByRole('heading', { name: 'Nobody’s crying' })).toBeVisible()
})

// Moves are read out, because the picture cannot be.
test('each move is read out', async ({ page }) => {
  await openToday(page)
  await seat(page, 'keith', 4)
  await expect(page.getByText('Keith is in chair 5.')).toHaveRole('status')
})
