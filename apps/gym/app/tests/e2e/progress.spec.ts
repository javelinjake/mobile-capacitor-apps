import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

async function bench(page: Page, kg: string) {
  await page.goto('/exercises')
  await page.getByRole('button', { name: 'Barbell Bench press' }).click()
  await page.getByRole('textbox', { name: 'Total load (kg)' }).fill(kg)
  await page.getByRole('button', { name: 'Log set 1' }).click()
}

async function finish(page: Page) {
  await page.getByRole('link', { name: 'Finish workout' }).click()
  await page.getByRole('button', { name: /^Finish/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Finish' }).click()
  await expect(page.getByText('Workout done.')).toBeVisible()
}

test('a record is called out, charted, and gone again once the slip is corrected', async ({ page }) => {
  await bench(page, '40')
  await expect(page.getByRole('heading', { name: 'Set 1 logged. Take a breather.' })).toBeVisible()
  await finish(page)
  await bench(page, '45')
  await expect(page.getByRole('heading', { name: 'Set 1 logged. A new record.' })).toBeVisible()
  await finish(page)
  await expect(page.getByRole('region', { name: 'New records' })).toContainText('Heaviest weight 45 kg, was 40 kg')

  await page.getByRole('button', { name: 'Home' }).click()
  await page.getByRole('link', { name: 'Progress' }).click()
  await expect(page.getByRole('button', { name: 'This week: 1 day, 2 sets' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('link', { name: /^Bench press/ }).click()
  await expect(page.getByRole('img', { name: /^Estimated max for Bench press over 2 sessions, from 50.7 kg/ })).toBeVisible()
  expect(await page.locator('main').evaluate(main => main.scrollWidth <= main.clientWidth)).toBe(true)

  await page.getByRole('link', { name: /8 × 45 kg/ }).click()
  await page.getByRole('link', { name: 'Edit set 1, Bench press' }).click()
  await page.getByRole('textbox', { name: 'Total load (kg)' }).fill('35')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText('8 × 35 kg')).toBeVisible()
  await expect(page.getByRole('region', { name: 'New records' })).toHaveCount(0)
})
