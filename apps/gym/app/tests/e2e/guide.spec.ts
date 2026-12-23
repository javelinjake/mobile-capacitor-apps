import { expect, test } from '@playwright/test'

test('read how to do a move from the picker and mid-set without losing your place', async ({ page }) => {
  await page.goto('/exercises')
  const search = page.getByRole('combobox', { name: 'Search exercises' }).or(page.getByRole('textbox', { name: 'Search exercises' })).or(page.getByRole('searchbox', { name: 'Search exercises' }))
  await search.fill('bench press')
  await page.getByRole('button', { name: 'How to do Bench press', exact: true }).click()
  const sheet = page.getByRole('dialog', { name: 'Bench press' })
  await expect(sheet.getByText('Set up')).toBeVisible()
  await expect(sheet.getByText(/^Draft guide\. It has not yet been reviewed/)).toBeVisible()
  await sheet.getByRole('button', { name: 'Close' }).click()
  await expect(search).toHaveValue('bench press')

  await page.getByRole('button', { name: 'Barbell Bench press', exact: true }).click()
  await page.getByRole('textbox', { name: 'Reps' }).fill('11')
  await page.getByRole('button', { name: 'How to do Bench press' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('textbox', { name: 'Reps' })).toHaveValue('11')
})
