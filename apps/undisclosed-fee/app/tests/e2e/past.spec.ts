import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'
import { playedInLeagues, seenHowToPlay, signAll } from './helpers'

// Past days: a closed day played late, for nothing. The week table must read the same before and after.

async function skipDays(page: Page, days: number) {
  await page.goto('/settings')
  for (let day = 0; day < days; day++) {
    await page.getByText('Skip to tomorrow').click()
    // The same toast again is one toast with a count, not a second one.
    await expect(page.getByText('A day later')).toBeVisible()
    if (day > 0)
      await expect(page.getByText(`×${day + 1}`)).toBeVisible()
  }
}

async function weekRow(page: Page) {
  await page.goto('/leagues')
  await page.getByRole('link', { name: /The Lads/ }).click()
  await page.getByRole('radio', { name: 'Week' }).click()
  const row = page.getByRole('list', { name: /The Lads this week/ }).getByRole('listitem').filter({ hasText: 'You' })
  await expect(row).toBeVisible()
  return (await row.textContent())!.replace(/\s+/g, ' ')
}

async function profileStats(page: Page) {
  await page.goto('/profile')
  await expect(page.getByText('Days played')).toBeVisible()
  return (await page.getByRole('main').textContent())!.replace(/\s+/g, ' ')
}

test('a missed day is played late and changes nothing that counts', async ({ page }) => {
  await playedInLeagues(page, ['The Lads'])
  await page.getByText('Mates play now').click()
  await expect(page.getByText('The mates have played')).toBeVisible()
  // Two days on: the day in between was missed.
  await skipDays(page, 2)
  const before = { week: await weekRow(page), profile: await profileStats(page) }

  await page.goto('/today')
  await page.getByRole('link', { name: /Missed a day\? Play it\. It doesn't count\./ }).click()
  await expect(page.getByRole('heading', { name: 'Past days' })).toBeVisible()
  const days = page.getByRole('region', { name: 'Past days' }).getByRole('listitem')
  // Yesterday was missed, the day before was played for real, and today's own five are never on the list.
  await expect(days).toHaveCount(4)
  await expect(days.nth(0)).toContainText('Missed')
  await expect(days.nth(1)).toContainText(/Played · £\d+m/i)

  await days.nth(0).getByRole('link').click()
  await expect(page.getByText('Past day · doesn\'t count')).toBeVisible()
  await signAll(page)
  await expect(page.getByText('Past day · doesn\'t count')).toBeVisible()
  await page.getByRole('link', { name: 'See your window' }).click()
  await expect(page.getByText('Total spend')).toBeVisible()
  await expect(page.getByText('Past day · doesn\'t count')).toBeVisible()
  await expect(page.getByRole('link', { name: 'My answer should have counted' })).toHaveCount(0)

  // Every valid answer opens for a day played late, the same as for a real one.
  await page.getByRole('button', { name: /See every answer/ }).first().click()
  await expect(page.getByRole('dialog').getByText(/valid answers?/)).toBeVisible()
  await page.getByRole('button', { name: 'Close' }).click()

  // The league's answers that day: named by its date, and the late game is not in them.
  await page.getByRole('link', { name: 'See what your league signed that day' }).click()
  await expect(page.getByRole('table', { name: 'Everyone\'s answers that day' })).toBeVisible()
  await expect(page.getByText('3 of 4 played')).toBeVisible()
  await expect(page.getByText('Did not play')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Share who\'s played' })).toHaveCount(0)

  await page.goto('/past')
  await expect(days.nth(0)).toContainText(/Played late · £\d+m · doesn't count/i)
  // It cannot be played twice: the row opens the result, and the play address goes there too.
  const late = await days.nth(0).getByRole('link').getAttribute('href')
  await page.goto(`${late}/play`)
  await expect(page.getByText('Total spend')).toBeVisible()

  expect(await weekRow(page)).toBe(before.week)
  expect(await profileStats(page)).toBe(before.profile)
})

test('a new player can try a past day first, behind the how-to-play cards', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Try a past day first' }).click()
  await page.getByRole('region', { name: 'Past days' }).getByRole('link').first().click()
  // The cards come first here too, and no clock runs behind them.
  await expect(page.getByRole('heading', { name: '5 questions a day' })).toBeVisible()
  await page.getByRole('button', { name: 'Skip' }).click()
  await expect(page.getByText('Question 1 of 5')).toBeVisible()
  await expect(page.getByText('0:30')).toBeVisible()
})

test('four tab labels each stay on one line on a small phone', async ({ page }) => {
  await seenHowToPlay(page)
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/past')
  const tabs = page.getByRole('navigation', { name: 'Primary' }).getByRole('link')
  await expect(tabs).toHaveCount(4)
  const boxes = await tabs.evaluateAll(links => links.map((link) => {
    const label = link.querySelector('span')!
    return { height: label.getBoundingClientRect().height, lineHeight: Number.parseFloat(getComputedStyle(label).lineHeight), fits: label.getBoundingClientRect().width <= link.getBoundingClientRect().width }
  }))
  for (const box of boxes) {
    expect(box.height).toBeLessThan(box.lineHeight * 1.5)
    expect(box.fits).toBe(true)
  }
})
