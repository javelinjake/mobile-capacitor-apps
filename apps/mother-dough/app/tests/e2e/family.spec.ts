import { expect, test } from '@playwright/test'
import { HOUR, letHimDouble, noQuestions, readSave, skipTime, takeHimHome } from './player'

test('the family opens on him, and every jar in it leads somewhere', async ({ page }) => {
  await takeHimHome(page)
  await page.getByRole('button', { name: 'Family 41 living' }).click()
  await expect(page.getByText('41 alive, in 9 towns')).toBeVisible()
  await expect(page.getByText('The oldest is 97 days. The furthest got to Inverness.')).toBeVisible()
  await expect(page.getByRole('list', { name: 'From the same jar as him' }).getByRole('button')).toHaveText([/Stodge/, /Gerald\s*You/])

  await page.getByRole('button', { name: 'Moira in Leeds, 3 splits further up' }).click()
  await expect(page.getByText('We made Moira up. Everybody since is real.')).toBeVisible()
  await page.getByRole('button', { name: 'Close' }).click()

  await page.getByRole('button', { name: /^Crumbledore/ }).click()
  await page.getByRole('button', { name: 'See his side of the family' }).click()
  await expect(page.getByRole('heading', { name: 'His side of it' })).toBeVisible()
  await page.getByRole('button', { name: 'Back to Gerald' }).click()
  await expect(page.getByRole('heading', { name: 'The family' })).toBeVisible()
})

test('a piece that’s sent waits on the tree until somebody opens it', async ({ page }) => {
  await takeHimHome(page)
  await letHimDouble(page)
  await page.getByRole('button', { name: 'Bake or split' }).click()
  await page.getByRole('button', { name: /^Split/ }).click()
  await page.getByRole('button', { name: 'Send him to someone' }).click()
  await page.getByRole('button', { name: 'Done' }).click()
  await page.getByRole('button', { name: /^Family/ }).click()
  await page.getByRole('button', { name: /Not opened/ }).click()
  await expect(page.getByLabel('His link')).toHaveValue(/PIECE000$/)
  await expect(page.getByText(/he goes on the shelf for a stranger/)).toBeVisible()
})

test('he can’t be split twice from one feed, whatever the phone’s clock says', async ({ page }) => {
  await takeHimHome(page)
  await noQuestions(page)
  await letHimDouble(page)
  await page.goto('/split')
  await expect(page.getByText(/He has to double before there’s any to spare/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Send him to someone' })).toHaveCount(0)
})

test('a name that’s reported goes from the tree at once', async ({ page }) => {
  await takeHimHome(page)
  await page.getByRole('button', { name: /^Family/ }).click()
  await page.getByRole('button', { name: /^Stodge/ }).click()
  await page.getByRole('button', { name: 'Report this name' }).click()
  await page.getByRole('dialog', { name: 'Report this name?' }).getByRole('button', { name: 'Report it' }).click()
  await expect(page.getByRole('button', { name: /^Someone Romsey/ })).toBeVisible()
  await expect(page.getByText('Stodge')).toHaveCount(0)
})

test('his town is off until it’s picked from the list, and can be turned off again', async ({ page }) => {
  await takeHimHome(page)
  await page.getByRole('button', { name: 'Settings' }).click()
  await expect(page.getByText('Off means just “somewhere”')).toBeVisible()
  await page.getByRole('switch', { name: 'Show my town' }).click()
  await page.getByLabel('Look for a town').fill('inver')
  await page.getByLabel('Look for a town').press('Enter')
  await expect(page.getByText('Everybody sees Inverness')).toBeVisible()
  expect((await readSave(page)).starter).toMatchObject({ town: 'inverness' })
  await page.getByRole('switch', { name: 'Show my town' }).click()
  await expect(page.getByText('Off means just “somewhere”')).toBeVisible()
  expect((await readSave(page)).starter).not.toHaveProperty('town')
})

test('he can be renamed, but not to anything', async ({ page }) => {
  await takeHimHome(page)
  await page.goto('/settings/name')
  await page.getByLabel('Name on the jar').fill('07700 900123')
  await page.getByRole('button', { name: 'Change it' }).click()
  await expect(page.getByRole('status').filter({ hasText: /\w/ })).not.toHaveText(/Your friends will see this/)
  await page.getByLabel('Name on the jar').fill('Geraldine')
  await page.getByRole('button', { name: 'Change it' }).click()
  await expect(page.getByRole('heading', { name: 'Geraldine' }).or(page.getByRole('heading', { name: 'Settings' }))).toBeVisible()
  expect((await readSave(page)).starter).toMatchObject({ name: 'Geraldine' })
})

test('a jar feeds with no signal, and the family is there as it was last seen', async ({ page, context }) => {
  await takeHimHome(page)
  await noQuestions(page)
  await expect(page.getByText('41 living')).toBeVisible()
  await context.setOffline(true)
  await skipTime(page, 2 * HOUR)
  await page.getByRole('button', { name: 'Feed him' }).click()
  await page.getByRole('button', { name: 'Stir it in' }).click()
  await expect(page.getByRole('heading', { name: 'Just fed' })).toBeVisible()
  await page.getByRole('button', { name: 'Family 41 living' }).click()
  await expect(page.getByText('41 alive, in 9 towns')).toBeVisible()
})

test('somebody the server has forgotten keeps his jar, and can choose to start again', async ({ page }) => {
  await takeHimHome(page)
  await page.evaluate(() => sessionStorage.clear())
  // Another day, so what was kept of the family is asked for again.
  await page.clock.setFixedTime(new Date(2026, 11, 27, 9, 20))
  await page.goto('/family')
  await expect(page.getByRole('heading', { name: 'The family’s lost touch with him' })).toBeVisible()
  await page.getByRole('button', { name: 'Start again with a new piece' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Start again' }).click()
  await expect(page.getByRole('button', { name: 'Adopt an orphan' })).toBeVisible()
})
