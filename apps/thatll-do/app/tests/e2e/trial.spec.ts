import { expect, test } from '@playwright/test'
import { bringHome, openGame, readSave, setOff, upTo } from './player'

test('a table with mates, and a go that lands on it', async ({ page }) => {
  await openGame(page, upTo(3, 26))
  await page.getByRole('button', { name: 'Weekly trial' }).click()
  await expect(page.getByRole('heading', { name: / trial$/ })).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: 'You' })).toContainText('not been yet')

  await page.getByRole('button', { name: 'Play against mates' }).click()
  await page.getByLabel('Your first name').fill('Sam')
  await page.getByRole('button', { name: 'Start a table' }).last().click()
  // A new table is no use without its code.
  const sheet = page.getByRole('dialog', { name: 'Your table' })
  await expect(sheet.getByLabel('Table code')).toHaveValue('WALLOP')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listitem')).toHaveCount(5)

  await page.getByRole('button', { name: 'Go one of three' }).click()
  await setOff(page)
  await bringHome(page, { out: 1, seconds: 20 })
  await page.getByRole('button', { name: 'That’ll do' }).click()
  await expect(page.getByRole('heading', { name: 'One left out' })).toBeVisible()
  await expect(page.getByText(/One lost, which adds 10 seconds, so that’s 0:3\d/)).toBeVisible()
  await page.getByRole('button', { name: 'See the table' }).click()
  await expect(page.getByRole('listitem').first()).toContainText('You')
  await expect(page.getByRole('listitem').first()).toContainText('1 lost, 10 seconds')
  await expect(page.getByRole('button', { name: 'Go two of three' })).toBeVisible()
})

test('walking away from a go still counts it', async ({ page }) => {
  await openGame(page)
  await page.goto('/trial')
  await page.getByRole('button', { name: 'Go one of three' }).click()
  await setOff(page)
  await page.getByRole('button', { name: 'Pause' }).click()
  await page.getByRole('button', { name: 'Leave the field' }).click()
  await expect(page.getByText('It’s begun, so it counts as one of your three')).toBeVisible()
  await page.getByRole('button', { name: 'Leave it' }).click()
  await expect(page.getByRole('button', { name: 'Go two of three' })).toBeVisible()
})

test('three goes is all there are until Monday', async ({ page }) => {
  await openGame(page, { trial: { week: '2026-12-21', begun: 3, goes: [{ go: 1, seconds: 63, lost: 0 }] } })
  await page.goto('/trial')
  await expect(page.getByText('That’s your three goes. There’s a new trial on Monday.')).toBeVisible()
  await page.goto('/trial/go')
  await expect(page).toHaveURL(/\/trial$/)
})

test('leaving the table takes the name off the server and keeps the goes', async ({ page }) => {
  await openGame(page)
  await page.goto('/trial')
  await page.getByRole('button', { name: 'Play against mates' }).click()
  await page.getByRole('radio', { name: 'Join one' }).click()
  await page.getByLabel('Your first name').fill('Sam')
  await page.getByLabel('The table’s code').fill('nope')
  await page.getByRole('button', { name: 'Join the table' }).click()
  await expect(page.getByRole('alert')).toContainText('no table with that code')
  await page.getByLabel('The table’s code').fill('wallop')
  await page.getByRole('button', { name: 'Join the table' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(5)

  await page.goto('/settings')
  await page.getByRole('button', { name: 'Take me off the trial table' }).click()
  await page.getByRole('button', { name: 'Leave the table' }).click()
  await expect(page.getByText('You’re off the table')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Take me off the trial table' })).toBeHidden()
  expect((await readSave(page)).entry).toBeUndefined()
})
