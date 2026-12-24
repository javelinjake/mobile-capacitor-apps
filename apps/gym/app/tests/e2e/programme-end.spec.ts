import type { Page } from '@playwright/test'
import { expect, test } from './gym-test'

async function logAndFinish(page: Page, kg?: string) {
  if (kg)
    await page.getByRole('textbox', { name: 'Total load (kg)' }).fill(kg)
  await page.getByRole('button', { name: 'Log set 1' }).click()
}

async function finish(page: Page) {
  await page.getByRole('link', { name: 'Finish workout' }).or(page.getByRole('button', { name: 'Finish workout' })).click()
  await page.getByText('All done?').waitFor()
  await page.getByRole('button', { name: /^Finish/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Finish' }).click()
}

test('warm up, say why a weight changed, and reach the end of a programme', async ({ page }) => {
  await page.goto('/exercises')
  await page.getByRole('button', { name: 'Barbell Bench press', exact: true }).click()
  await page.getByRole('textbox', { name: 'Total load (kg)' }).fill('60')
  await page.getByRole('button', { name: /^Warm-up/ }).click()
  const sheet = page.getByRole('dialog', { name: 'Warm-up' })
  // Ticked once it is saved, a moment after the tap, so the next line waits for it.
  await sheet.getByRole('checkbox', { name: /^5 × 30 kg/ }).click()
  await expect(sheet.getByRole('checkbox', { name: /^5 × 30 kg/ })).toBeChecked()
  await sheet.getByRole('button', { name: 'Back to the set' }).click()
  await expect(page.getByRole('button', { name: 'Warm-up 1 of 3 done' })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Total load (kg)' })).toHaveValue('60')
  await logAndFinish(page)
  await expect(page.getByText('Warm-up: 5 × 30 kg')).toBeVisible()
  await expect(page.getByText('1 set saved on this device')).toBeVisible()
  await finish(page)

  // One day, four rounds, from that session.
  await page.goto('/programmes')
  await page.getByRole('button', { name: 'Use this session' }).click()
  await page.getByRole('combobox', { name: 'Length' }).selectOption('4')
  // It shows the new length once that is saved, and the next line leaves the page.
  await expect(page.getByRole('combobox', { name: 'Length' })).toHaveValue('4')
  for (let round = 1; round <= 4; round++) {
    await page.goto('/')
    await expect(page.getByText(`Round ${round} of 4`)).toBeVisible()
    await page.getByRole('button', { name: 'Start My programme' }).click()
    await logAndFinish(page, String(60 + round * 5))
    if (round === 1) {
      await page.getByRole('button', { name: 'Too easy' }).click()
      await expect(page.getByRole('button', { name: 'Too easy' })).toHaveAttribute('aria-pressed', 'true')
    }
    await finish(page)
  }
  await expect(page.getByRole('link', { name: /See your My programme round-up/ })).toBeVisible()
  await page.goto('/')
  await page.getByRole('link', { name: 'See your round-up' }).click()
  await expect(page.getByText('First to last')).toBeVisible()
  await page.getByRole('button', { name: 'Go round again, 4 more rounds' }).click()
  await expect(page.getByText('Round 1 of 4')).toBeVisible()
  await page.getByRole('link', { name: 'Another day' }).click()
  await expect(page.getByText(/^Why you changed them: too easy 1\.$/)).toBeVisible()
})
