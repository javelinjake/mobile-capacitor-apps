import { expect, foundClub, test, todoList } from './helpers'

test.describe('Shop @shop', () => {
  test('shows what money buys before it is bought, and the League Pass turns on the premium track', async ({ page }) => {
    await foundClub(page)
    await page.goto('/shop')
    await expect(page.getByText('Playtest build: purchases are pretend')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Starter offer' }).getByText('Star Signing', { exact: true })).toBeVisible()
    await expect(page.getByText(/Packs are never sold for money/)).toBeVisible()
    await expect(page.getByText(/One payment, does not renew/)).toBeVisible()

    await page.getByRole('button', { name: /^Buy League Pass/ }).click()
    await expect(page.getByText('Active for this season')).toBeVisible()
    await page.goto('/pass')
    await expect(page.getByText(/League Pass active for this season/)).toBeVisible()
  })

  test('the starter offer pays a Star Signing: three named Stars, and the chosen one joins the squad', async ({ page }) => {
    await foundClub(page)
    await page.goto('/shop')
    await page.getByRole('button', { name: /^Buy Starter offer/ }).click()
    await expect(page.getByRole('region', { name: 'Starter offer' })).toBeHidden()
    await page.goto('/club')
    await (await todoList(page)).getByRole('link', { name: /^Star Signing/ }).click()
    await expect(page.getByRole('button', { name: 'Sign' })).toHaveCount(3)
    // Each says what they would do for this club, so the pick is an informed one.
    await expect(page.getByText(/^(New to your club|You have them)/)).toHaveCount(3)
    await page.getByRole('button', { name: 'Sign' }).first().click()
    await expect(page.getByRole('button', { name: 'Players (6)' })).toBeVisible()
  })

  test('coins buy a player from the club\'s own transfer list, and the Pro offer', async ({ page }) => {
    await foundClub(page)
    await page.evaluate(() => window.__pixelPitchPlaytest!.grant({ coins: 100_000 }))
    // The transfer list has a page of its own, opened from Packs (and from a tile on Club).
    await page.goto('/packs')
    await page.getByRole('link', { name: /^Transfer list/ }).click()
    await expect(page).toHaveURL(/\/transfers$/)
    const list = page.getByRole('region', { name: 'Transfer list' })
    await expect(list.getByRole('listitem')).toHaveCount(4)
    await list.getByRole('button', { name: /^Buy .* for 6,000 coins$/ }).first().click()
    // A player the club already has stacks as a copy (the mock club's id, and so its list, is random).
    await expect(page.getByText(/( signed|: a copy on their card)$/)).toBeVisible()
    await expect(list.getByRole('button', { name: /: Bought$/ })).toHaveCount(1)
    // Tapping a player shows their stats before buying.
    await list.getByRole('button', { name: /: see stats$/ }).first().click()
    await expect(page.getByRole('dialog').getByLabel('Ratings')).toBeVisible()
    await page.getByRole('button', { name: 'Close' }).click()
    await page.goto('/packs')
    await expect(page.getByRole('list', { name: 'In the Pro offer' }).getByRole('listitem')).toHaveCount(3)
    await page.getByRole('button', { name: /^Sign the Pro offer for 8,000 coins$/ }).click()
    await expect(page.getByRole('heading', { name: 'Your new players' })).toBeVisible()
  })

  test('the crest on the Club screen opens Club look', async ({ page }) => {
    await foundClub(page)
    await page.goto('/club')
    await page.getByRole('link', { name: 'Club look: kits and crest' }).click()
    await expect(page).toHaveURL(/\/club\/look$/)
    await expect(page.getByRole('region', { name: 'Club look' })).toBeVisible()
  })

  test('gems buy a new kit, worn at once', async ({ page }) => {
    await foundClub(page)
    await page.goto('/shop')
    await page.getByRole('button', { name: /^Buy Bag of gems/ }).click()
    await page.getByRole('list', { name: 'Premium kits' }).getByRole('button', { name: '150 gems' }).first().click()
    await page.getByRole('dialog', { name: /^Spend 150 gems on the .+ kit\?$/ }).getByRole('button', { name: 'Spend 150 gems' }).click()
    await expect(page.getByRole('button', { name: 'Claret and sky', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('button', { name: 'You are wearing Claret and sky' })).toBeDisabled()
  })

  test('bench places cost 50 gems, and asking first means a stray tap spends nothing', async ({ page }) => {
    await foundClub(page)
    await page.goto('/shop')
    await page.getByRole('button', { name: /^Buy Bag of gems/ }).click()
    const gems = page.getByRole('region', { name: 'Spend gems' })
    await gems.getByRole('button', { name: '50 gems' }).nth(1).click()
    const ask = page.getByRole('dialog', { name: 'Spend 50 gems on 5 bench places?' })
    await expect(ask.getByText(/^You will have \d+ gems left\./)).toBeVisible()
    // Cancelled: nothing bought.
    await ask.getByRole('button', { name: 'Cancel' }).click()
    await expect(gems.getByText('Your bench holds 60.')).toBeVisible()
    // Confirmed: five more places.
    await gems.getByRole('button', { name: '50 gems' }).nth(1).click()
    await ask.getByRole('button', { name: 'Spend 50 gems' }).click()
    await expect(gems.getByText('Your bench holds 65.')).toBeVisible()
  })
})
