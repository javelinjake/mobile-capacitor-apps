import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

test('a new phone sees the cards once, can skip them, and can read them again', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Log a set. Put the phone down.' })).toBeVisible()
  await page.getByRole('button', { name: 'Skip' }).click()
  await expect(page.getByRole('switch', { name: 'Vibration' })).toBeChecked()
  await page.getByRole('switch', { name: 'Keep the screen on' }).click()
  await page.getByRole('button', { name: 'Start training' }).click()
  await expect(page.getByRole('link', { name: 'Start empty workout' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('link', { name: 'Start empty workout' })).toBeVisible()

  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('switch', { name: 'Keep the screen on' })).toBeChecked()
  await page.getByRole('button', { name: 'How Gym works' }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Got it' }).click()
  await page.getByRole('button', { name: 'About and privacy' }).click()
  await expect(page.getByText(/^Nothing, unless you export a file/)).toBeVisible()
})

test('repeat a past session from History and export every set', async ({ page }) => {
  await page.goto('/exercises')
  await page.getByRole('button', { name: 'Barbell Bench press', exact: true }).click()
  await page.getByRole('textbox', { name: 'Total load (kg)' }).fill('40')
  await page.getByRole('button', { name: 'Log set 1' }).click()
  await page.getByRole('link', { name: 'Finish workout' }).click()
  await page.getByRole('button', { name: /^Finish/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Finish' }).click()
  // Correcting a set just after finishing comes back to the same screen, not to an old session.
  await page.getByRole('link', { name: 'Edit set 1, Bench press' }).click()
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText('Workout done.')).toBeVisible()
  await page.getByRole('button', { name: 'Finish →' }).click()

  await page.getByRole('link', { name: 'History (1)' }).click()
  await page.getByRole('link', { name: /Bench press/ }).click()
  await page.getByRole('button', { name: 'Do this workout again' }).click()
  await expect(page.getByRole('textbox', { name: 'Total load (kg)' })).toHaveValue('40')

  await page.goto('/settings/backup')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export history (CSV)' }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('gym-history.csv')
  expect(await readFile(await file.path(), 'utf8')).toMatch(/,Bench press,Barbell,1,8,40,Total,,,\r\n$/)
})
