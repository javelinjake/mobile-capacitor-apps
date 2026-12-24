import type { Game } from '@ld/treble-top-core'
import type { Page } from '@playwright/test'
import { newGame, newMatch } from '@ld/treble-top-core'
import { expect, test } from '@playwright/test'
import { openGame, readSave, skipDays } from './player'

type Run = Game['run']

/** Home, with a run waiting at the door of the second pub. */
async function openAtTheDoor(page: Page) {
  await openGame(page)
  const { cabinet } = await readSave(page)
  const game = newGame(7, 'free')
  const run: Run = { ...game.run, match: 3, mats: ['fat', 'heavy', 'dog'] }
  await openGame(page, {
    warmedUp: true,
    cabinet: { ...cabinet, landlords: ['sheila'] },
    play: { game: { ...game, run, match: newMatch(run) }, cabinetBefore: cabinet },
  })
}

test('the game is offered at the second pub’s door, and the run goes on once it is paid for', async ({ page }) => {
  await openAtTheDoor(page)
  await page.getByRole('button', { name: 'Carry on your run' }).click()
  await expect(page.getByRole('heading', { name: 'The Anchor’s beaten. Two pubs to go.' })).toBeVisible()
  await page.getByRole('button', { name: 'Buy it for £4.99' }).click()

  await expect(page.getByRole('heading', { name: 'The Lamb and Flag' })).toBeVisible()
  expect(await readSave(page)).toMatchObject({ unlocked: true, play: { game: { run: { match: 3, mats: ['fat', 'heavy', 'dog'] } } } })
})

test('The Anchor can be played for ever without paying', async ({ page }) => {
  await openAtTheDoor(page)
  await page.getByRole('button', { name: 'Carry on your run' }).click()
  await page.getByRole('button', { name: 'Play The Anchor again' }).click()
  await expect(page.getByRole('heading', { name: 'The Anchor' })).toBeVisible()
  expect((await readSave(page)).unlocked).toBe(false)
})

test('the first night is free, and the next one comes with the game', async ({ page }) => {
  await openGame(page, { warmedUp: true })
  await page.getByRole('button', { name: /Tonight’s run/ }).click()
  await page.getByRole('button', { name: 'Play tonight’s run' }).click()
  await page.getByRole('button', { name: 'Pause' }).click()
  await page.getByRole('button', { name: /^Stop for now/ }).click()

  await skipDays(page, 1)
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: /Tonight’s run/ }).click()
  await page.getByRole('button', { name: 'See what you get' }).click()
  await expect(page.getByRole('button', { name: 'Buy it for £4.99' })).toBeVisible()
})
