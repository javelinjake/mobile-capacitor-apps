import type { Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

/**
 * Automated accessibility checks (axe, WCAG 2.1 A and AA rules) on each main screen. They catch what a machine can:
 * names, roles, contrast, labels. They do not replace trying a screen with a screen reader and a keyboard.
 */
async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map(({ id, help, nodes }) => `${id}: ${help} (${nodes.map(node => `${node.target.join(' ')} ${node.failureSummary}`).join(', ')})`)).toEqual([])
}

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => localStorage.setItem('template-welcome', 'seen'))
})

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`Accessibility in ${colorScheme} mode @a11y`, () => {
    test.use({ colorScheme })

    test('the sign-in screen, before and after a failed submit', async ({ page }) => {
      await page.goto('/login')
      await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
      await expectNoViolations(page)
      // A submitted empty form shows its errors, which must be linked to their fields.
      await page.getByRole('button', { name: 'Sign in' }).click()
      await expectNoViolations(page)
    })

    test('the signed-in tabs', async ({ page }) => {
      await page.goto('/login')
      await page.getByLabel('Email').fill('user-a@example.com')
      await page.getByLabel('Password').fill('secret')
      await page.getByRole('button', { name: 'Sign in' }).click()
      await expect(page).toHaveURL(/\/home/)
      await expectNoViolations(page)

      const nav = page.getByRole('navigation', { name: 'Primary' })
      await nav.getByRole('link', { name: 'Notes' }).click()
      await expect(page.getByText('Welcome')).toBeVisible()
      await expectNoViolations(page)

      await nav.getByRole('link', { name: 'Settings' }).click()
      await expect(page).toHaveURL(/\/settings/)
      await expectNoViolations(page)
    })
  })
}
