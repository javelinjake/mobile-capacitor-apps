import { expect, test } from '@playwright/test'
import { dragCard, finishMeeting, openGame, readSave, vote } from './player'

// The first thing anybody does: take the job by dragging Mr Rook's card, then vote on something real.
test('dragging the first card takes the job @smoke', async ({ page }) => {
  await openGame(page)
  await page.getByRole('button', { name: /^Start a new term/ }).click()
  await expect(page.getByText('Drag the card left or right to decide')).toBeVisible()

  await dragCard(page, 150)
  await expect(page.getByText('Let go to accept')).toBeVisible()
  await page.mouse.up()

  await expect(page.getByRole('heading', { name: 'May meeting, item 2 of 4' })).toBeVisible()
  await expect(page.getByText('Your first month in the chair')).toBeVisible()
})

// The whole loop: four motions, the minutes, on to the next meeting, and still there after closing the game.
test('a meeting ends in minutes and is kept @smoke', async ({ page }) => {
  await openGame(page)
  await page.getByRole('button', { name: /^Start a new term/ }).click()
  await vote(page, 'yes')
  await finishMeeting(page)
  await expect(page.getByRole('heading', { name: 'Minutes, May' })).toBeVisible()
  await expect(page.getByText('The new chair')).toBeVisible()

  await page.getByRole('button', { name: 'On to June' }).click()
  await expect(page.getByRole('heading', { name: 'June meeting, item 1 of 4' })).toBeVisible()
  const { current } = (await readSave(page)).term!

  await page.goto('/')
  await page.getByRole('button', { name: /Carry on June meeting, item 1/ }).click()
  expect((await readSave(page)).term!.current).toBe(current)
})
