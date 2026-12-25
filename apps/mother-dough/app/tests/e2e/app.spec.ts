import { expect, test } from '@playwright/test'
import { changeSave, DAY, feedHim, FRIENDS_LINK, HOUR, letHimDouble, noQuestions, open, readSave, skipTime, takeHimHome } from './player'

// The whole idea in one go: a friend's link, a name, a wait, and half of him on to somebody else.
test('a piece from a friend is named, doubles, and is passed on @smoke', async ({ page }) => {
  await takeHimHome(page)
  await expect(page.getByText('Started by Moira in Leeds, 2026')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Full for now' })).toBeDisabled()
  await letHimDouble(page)
  await page.getByRole('button', { name: 'Bake or split' }).click()
  await page.getByRole('button', { name: /^Split/ }).click()
  await page.getByRole('button', { name: 'Send him to someone' }).click()
  await expect(page.getByRole('heading', { name: 'He’s packed and ready' })).toBeVisible()
  await expect(page.getByLabel('His link')).toHaveValue(/\/gift\/\w+$/)
})

test('he is fed, and asks once whether to say when he’s doubled @smoke', async ({ page }) => {
  await takeHimHome(page)
  await skipTime(page, 2 * HOUR)
  await page.getByRole('button', { name: 'Feed him' }).click()
  await page.getByRole('slider', { name: 'Water' }).fill('6')
  await expect(page.getByText('Extra water. Good for pizza.')).toBeVisible()
  await page.getByRole('button', { name: 'Stir it in' }).click()
  await page.getByRole('button', { name: 'Yes, tell me' }).click()
  expect(await readSave(page)).toMatchObject({ feeds: 1, starter: { water: 6 }, settings: { reminders: 'on' } })
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('somebody with no friend’s link adopts one off the shelf', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Adopt an orphan' }).click()
  await expect(page.getByText('A piece of Grandma Rye needs a home')).toBeVisible()
  await page.getByRole('button', { name: 'Take him home' }).click()
  await expect(page.getByText('He needs a name.')).toBeVisible()
  await page.getByLabel('Name on the jar').fill('Doughlene')
  await page.getByRole('button', { name: 'Take him home' }).click()
  await expect(page.getByRole('heading', { name: 'Doughlene' })).toBeVisible()
  expect(await readSave(page)).toMatchObject({ roots: { founder: 'moira', generation: 3 } })
})

test('a link that’s been opened, or has nothing behind it, still leads to somebody', async ({ page }) => {
  await open(page, '/gift/TOOLATE2')
  await expect(page.getByRole('heading', { name: 'Somebody got here first' })).toBeVisible()
  await open(page, '/gift/NOTHING1')
  await expect(page.getByRole('heading', { name: 'There’s no jar behind that link' })).toBeVisible()
  await page.getByRole('button', { name: 'Adopt an orphan' }).click()
  await expect(page.getByLabel('Name on the jar')).toBeVisible()
})

test('one jar each: another link leaves him where he is', async ({ page }) => {
  await takeHimHome(page)
  await open(page, FRIENDS_LINK)
  await expect(page.getByRole('heading', { name: 'You’ve already got Gerald' })).toBeVisible()
  await page.getByRole('button', { name: 'Back to Gerald' }).click()
  await expect(page.getByRole('heading', { name: 'Gerald', level: 1 })).toBeVisible()
})

test('baking takes half of him, and only what he’s fit for can be made', async ({ page }) => {
  await takeHimHome(page)
  await page.getByRole('button', { name: /^Baked/ }).click()
  await expect(page.getByText(/He has to double first/)).toBeVisible()
  await expect(page.getByRole('button', { name: /Pancakes/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Back' }).click()

  await letHimDouble(page)
  await page.getByRole('button', { name: 'Bake or split' }).click()
  await page.getByRole('button', { name: /^Bake/ }).click()
  await expect(page.getByText('He needs a wetter feed')).toBeVisible()
  await expect(page.getByRole('button', { name: /Pizza/ })).toHaveCount(0)
  await page.getByRole('button', { name: /Pancakes/ }).click()
  await expect(page.getByText('The first one’s always wrong.')).toBeVisible()
  await page.getByRole('button', { name: 'Lovely' }).click()
  await expect(page.getByRole('heading', { name: 'Half left' })).toBeVisible()
  await expect(page.getByText('1 bake')).toBeVisible()
})

test('left alone he sulks, and two feeds bring him round for nothing', async ({ page }) => {
  await takeHimHome(page)
  await noQuestions(page)
  await skipTime(page, 5 * DAY)
  await expect(page.getByRole('heading', { name: 'Sulking' })).toBeVisible()
  await page.getByRole('button', { name: 'Feed him' }).click()
  await page.getByRole('button', { name: 'Stir it in' }).click()
  await expect(page.getByText('One more feed')).toBeVisible()
  await skipTime(page, 2 * HOUR)
  await feedHim(page)
  await expect(page.getByRole('heading', { name: 'Just fed' })).toBeVisible()
})

test('the holiday fridge stops his clock until he’s taken out', async ({ page }) => {
  await takeHimHome(page)
  await skipTime(page, 3 * HOUR)
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('switch', { name: 'Holiday fridge' }).check()
  await page.getByRole('button', { name: 'Back' }).click()
  await skipTime(page, 21 * DAY)
  await expect(page.getByRole('heading', { name: 'In the fridge' })).toBeVisible()
  await page.getByRole('button', { name: 'Take him out' }).click()
  await expect(page.getByRole('heading', { name: /Rising|Getting there/ })).toBeVisible()
})

test('he says something when he’s tapped, and a screen reader hears how he is', async ({ page }) => {
  await takeHimHome(page)
  const him = page.getByRole('button', { name: /^Gerald, just fed, about/ })
  await him.click()
  await expect(page.getByRole('status').filter({ hasText: /\w/ })).toBeVisible()
})

test('a save from a newer app is left alone until this one is updated', async ({ page }) => {
  await takeHimHome(page)
  await changeSave(page, { version: 99 } as object)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Time for an update' })).toBeVisible()
})

test('a damaged save is fetched back from the family', async ({ page }) => {
  await takeHimHome(page)
  await noQuestions(page)
  await skipTime(page, 2 * HOUR)
  await feedHim(page)
  await page.evaluate(() => {
    for (const [key, kept] of Object.entries(localStorage))
      localStorage.setItem(key, kept.replace(/"sum":"\w+"/, '"sum":"damaged"'))
  })
  await page.reload()
  await page.getByRole('button', { name: 'Look for him' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete it and look' }).click()
  await expect(page.getByRole('heading', { name: 'Gerald', level: 1 })).toBeVisible()
  expect(await readSave(page)).toMatchObject({ feeds: 1, roots: { founder: 'moira', generation: 5 } })
})

test('dressing the jar costs what the store says, and he keeps what he’s given', async ({ page }) => {
  await takeHimHome(page)
  await page.getByRole('button', { name: /^Jars/ }).click()
  await page.getByRole('button', { name: 'Red cloth' }).click()
  await expect(page.getByText('Red cloth. The one that came with the jar.')).toBeVisible()
  await page.getByRole('button', { name: 'Football sock, in the set' }).click()
  await page.getByRole('button', { name: '£2.99 for the set' }).click()
  await page.getByRole('button', { name: 'Football sock' }).click()
  expect(await readSave(page)).toMatchObject({ ownsJars: true, look: 'sock' })
  await page.goto('/jars/buy')
  await expect(page.getByRole('heading', { name: 'Jars and cloths' })).toBeVisible()
})

test('deleting him empties the jar and goes back to the start', async ({ page }) => {
  await takeHimHome(page)
  await changeSave(page, { ownsJars: true })
  await page.goto('/privacy')
  await page.getByRole('button', { name: 'Delete my starter' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete him' }).click()
  await expect(page.getByRole('button', { name: 'Adopt an orphan' })).toBeVisible()
  expect(await readSave(page)).toMatchObject({ starter: null, ownsJars: true })
})
