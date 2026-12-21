import { expect, test } from '@playwright/test'
import { playedInLeagues, seenHowToPlay } from './helpers'

// A way home from anywhere: every screen off the tab bar has Home at the top left. The tab screens have the tabs.

test('Home is on every screen off the tab bar, and takes you there', async ({ page }) => {
  await playedInLeagues(page, ['The Lads'])
  await page.goto('/leagues')
  await page.getByRole('link', { name: /The Lads/ }).click()
  await expect(page).toHaveURL(/\/leagues\/[^/]+$/)
  const table = page.url()
  const screens = [table, `${table}/reveal`, `${table}/members`, '/settings', '/summary', '/join']
  for (const screen of screens) {
    await page.goto(screen)
    const home = page.getByRole('banner').getByRole('button', { name: 'Home' })
    await expect(home, screen).toBeVisible()
    const box = (await home.boundingBox())!
    expect(box.width, screen).toBeGreaterThanOrEqual(48)
    // Top left: nothing but Back may come before it.
    expect(box.x, screen).toBeLessThan(100)
  }
  await page.goto(`${table}/members`)
  await page.getByRole('button', { name: 'Home' }).click()
  await expect(page).toHaveURL(/\/today$/)
  await expect(page.getByRole('banner').getByRole('button', { name: 'Home' })).toHaveCount(0)
})

test('no Home on the tab screens: the tab bar is the way home', async ({ page }) => {
  await playedInLeagues(page, ['The Lads'])
  for (const screen of ['/today', '/leagues', '/past', '/profile']) {
    await page.goto(screen)
    await expect(page.getByRole('navigation', { name: 'Primary' }), screen).toBeVisible()
    await expect(page.getByRole('banner').getByRole('button', { name: 'Home' }), screen).toHaveCount(0)
  }
})

test('Back and Home are the same size, with a gap between them', async ({ page }) => {
  await seenHowToPlay(page)
  await page.goto('/settings')
  const back = (await page.getByRole('banner').getByRole('button', { name: 'Back' }).boundingBox())!
  const home = (await page.getByRole('banner').getByRole('button', { name: 'Home' }).boundingBox())!
  expect(back.width).toBeGreaterThanOrEqual(48)
  expect(back.width).toBe(home.width)
  expect(back.height).toBe(home.height)
  expect(home.x - (back.x + back.width)).toBeGreaterThanOrEqual(8)
})

test('no Home while a question is being answered', async ({ page }) => {
  await seenHowToPlay(page)
  await page.goto('/play')
  await expect(page.getByText('Question 1 of 5')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Home' })).toHaveCount(0)
})
