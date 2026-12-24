import process from 'node:process'
import { expect, test } from './gym-test'

test('installed web shell reopens a saved workout without a connection', async ({ context, page, browserName }) => {
  test.skip(process.env.GYM_E2E_PRODUCTION !== '1' || browserName !== 'chromium', 'Run against the production service worker on Chromium.')
  await page.goto('/')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
  await context.setOffline(true)
  await page.getByRole('link', { name: 'Start empty workout' }).click()
  await page.getByRole('button', { name: 'Barbell Bench press' }).click()
  await page.getByRole('textbox', { name: 'Total load (kg)' }).fill('40')
  await page.getByRole('button', { name: 'Log set 1' }).click()
  await expect(page.getByText('8 × 40 kg')).toBeVisible()
  await page.close()
  const reopened = await context.newPage()
  await reopened.goto('/')
  await expect(reopened.getByText('8 × 40 kg')).toHaveCount(1)
  await reopened.getByRole('link', { name: 'Edit set 1, Bench press' }).click()
  await reopened.getByRole('button', { name: 'Decrease reps' }).click()
  await reopened.getByRole('button', { name: 'Save changes' }).click()
  await reopened.reload()
  await expect(reopened.getByText('7 × 40 kg')).toHaveCount(1)
  // A screen that is not in the first download opens from what the service worker kept.
  await reopened.goto('/progress')
  await expect(reopened.getByRole('heading', { name: /^Your progress/ })).toBeVisible()
})
