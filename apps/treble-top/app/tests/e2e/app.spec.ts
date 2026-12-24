import { expect, test } from '@playwright/test'
import { changeSave, CHRISTMAS_EVE, finishMatch, flick, openGame, readSave, skipToTheLastDart, startRun, throwDart } from './player'

// The whole of the game in one go: flick until the match is over, and be let in or thrown out.
test('a match thrown with a finger ends in a beer mat or the door @smoke', async ({ page }) => {
  await startRun(page)
  await finishMatch(page)
  await expect(page.getByRole('heading', { name: /^Won with|^Barred for the night$/ })).toBeVisible()
})

test('the first run starts with three darts that don’t count', async ({ page }) => {
  await openGame(page)
  await page.getByRole('button', { name: 'New run' }).click()
  await page.getByRole('button', { name: 'Throw three to warm up' }).click()
  for (const said of ['Two to go', 'Last one', 'You’ll do.']) {
    await flick(page)
    await expect(page.getByRole('heading', { name: said })).toBeVisible()
  }
  await page.getByRole('button', { name: 'Into The Anchor' }).click()
  await expect(page.getByRole('heading', { name: 'The Anchor' })).toBeVisible()
  expect(await readSave(page)).toMatchObject({ warmedUp: true, play: { game: { darts: [] } } })
})

test('a run is still there after the game is closed, with the mat that was picked', async ({ page }) => {
  await startRun(page)
  await skipToTheLastDart(page)
  await finishMatch(page)
  await page.getByRole('main').getByRole('listitem').first().getByRole('button').click()
  await throwDart(page)
  const { play } = await readSave(page)
  expect(play!.game.run).toMatchObject({ match: 1, mats: [expect.any(String)] })

  await page.goto('/')
  await page.getByRole('button', { name: 'Carry on your run' }).click()
  await expect(page.getByRole('heading', { name: 'The Anchor' })).toBeVisible()
  expect((await readSave(page)).play).toEqual(play)
})

test('leaving in the middle of a match asks nothing and loses nothing', async ({ page }) => {
  await startRun(page)
  await throwDart(page)
  await page.getByRole('button', { name: 'Pause' }).click()
  await page.getByRole('button', { name: /^Stop for now/ }).click()
  await page.getByRole('button', { name: 'New run', exact: true }).click()
  await page.getByRole('dialog', { name: 'Start a new run?' }).getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('button', { name: 'Carry on your run' }).click()
  await expect(page.getByText('8 darts left')).toBeVisible()
})

test('tapping throws too, with a key as well as a finger', async ({ page }) => {
  await openGame(page, { warmedUp: true })
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('radio', { name: 'Tap' }).click()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'New run' }).click()
  await page.getByRole('button', { name: 'Throw', exact: true }).click()
  await expect(page.getByText('8 darts left')).toBeVisible()
  await page.getByRole('application').focus()
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press(' ')
  await expect(page.getByText('7 darts left')).toBeVisible()
})

test('tonight’s run is one go, and it goes up on the table', async ({ page }) => {
  await openGame(page, { warmedUp: true })
  await page.getByRole('button', { name: /Tonight’s run/ }).click()
  await page.getByRole('button', { name: 'Join with a code' }).click()
  await page.getByLabel('The table’s code').fill('bullseye')
  await page.getByLabel('Your first name').fill('Sam')
  await page.getByRole('button', { name: 'Join', exact: true }).click()
  const table = page.getByRole('region', { name: 'Quiz team' })
  await expect(table).toContainText('Still to play: Jo, you')

  await page.getByRole('button', { name: 'Play tonight’s run' }).click()
  // As far from the numbers that score as it goes, so that nobody wins.
  for (let i = 0; i < 27; i++)
    await page.keyboard.press('ArrowDown')
  await finishMatch(page)
  await page.getByRole('button', { name: 'See how the table did' }).click()
  await expect(table.getByRole('listitem').filter({ hasText: 'You' })).toContainText('0 of 9')
  await expect(page.getByRole('button', { name: 'Share tonight’s score' })).toBeVisible()
  await expect(page.getByRole('button', { name: /tonight’s run$/ })).toBeHidden()

  // Back is home, not the run again.
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByRole('button', { name: 'Tonight’s run Played.' })).toBeVisible()
  expect((await readSave(page)).nights[CHRISTMAS_EVE]!.game.stage).toBe('lost')
})

test('the cabinet shows what has been found, and reads it out', async ({ page }) => {
  await openGame(page)
  const { cabinet } = await readSave(page)
  await changeSave(page, { cabinet: { ...cabinet, mats: ['seven', 'dog'], landlords: ['norm'] } })
  await page.getByRole('button', { name: 'Trophy cabinet 2 of 40 mats, 1 of 6 landlords' }).click()
  await page.getByRole('button', { name: 'See all the mats' }).click()
  await page.getByRole('button', { name: 'Lucky sevens' }).click()
  await expect(page.getByRole('dialog', { name: 'Lucky sevens' })).toContainText('7s count as 27s')
})
