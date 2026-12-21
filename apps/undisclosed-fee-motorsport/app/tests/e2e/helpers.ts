import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

// The game's journeys are tested in the football app (`apps/undisclosed-fee/app/tests/e2e`), which runs the same
// screens. These helpers are for the few journeys that prove the motorsport edition is wired up.

/** For a journey that is not about the how-to-play cards: this phone has already seen them. */
export async function seenHowToPlay(page: Page) {
  await page.addInitScript(() => localStorage.setItem('uf-how-to-play', 'seen'))
}

/** Answers all five with the first name the suggestions offer: right or wrong, each gets a fee. */
export async function signAll(page: Page) {
  for (let index = 1; index <= 5; index++) {
    await expect(page.getByText(`Question ${index} of 5`)).toBeVisible()
    const box = page.getByRole('combobox', { name: 'Your answer' })
    await box.fill('Ham')
    await page.getByRole('option').first().click()
    await expect(page.getByRole('status').filter({ hasText: /Fee/ })).toBeVisible()
    if (index < 5)
      await page.getByRole('button', { name: 'Next question' }).click()
  }
}
