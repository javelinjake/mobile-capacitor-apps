import { expect, foundClub, test } from './helpers'

test.describe('Welcome @game', () => {
  test.use({ welcomeScreen: true })

  test('a new device makes its first choices once, keeps them in Settings, then founds a club', async ({ page }) => {
    await page.goto('/')
    const choices = page.getByRole('region', { name: 'Before kick-off' })
    await expect(choices).toBeVisible()
    // Each choice is already on the game's pick.
    await expect(choices.getByRole('switch', { name: /Sound effects/ })).toHaveAttribute('aria-checked', 'true')
    await expect(choices.getByRole('switch', { name: /Vibration/ })).toHaveAttribute('aria-checked', 'true')
    await expect(choices.getByRole('switch', { name: /Show hints/ })).toHaveAttribute('aria-checked', 'true')
    await expect(choices.getByRole('combobox')).toHaveValue('manual')

    await choices.getByRole('switch', { name: /Sound effects/ }).click()
    await choices.getByRole('combobox').selectOption('goals')
    await page.getByRole('button', { name: 'Continue' }).click()
    await expect(page.getByRole('heading', { name: 'Found your club' })).toBeVisible()

    // Once: a reload goes straight to founding the club.
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Found your club' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Before kick-off' })).toBeHidden()

    // The choices are the ones in Settings.
    await foundClub(page)
    await page.goto('/settings')
    await expect(page.getByRole('switch', { name: /Sound effects/ })).toHaveAttribute('aria-checked', 'false')
    await expect(page.getByRole('combobox', { name: /Match highlights/ })).toHaveValue('goals')
  })
})
