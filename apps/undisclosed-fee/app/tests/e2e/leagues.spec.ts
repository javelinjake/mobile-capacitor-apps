import { expect, test } from '@playwright/test'
import { frames, playedInLeagues, recordFrames } from './helpers'

// Leagues over a day: a nudge is used once everywhere, and nothing from yesterday or another league is ever drawn.

// Mid-morning: Rich has played, Tom and Adam have not, and it is outside their quiet hours.
const MORNING = new Date('2026-12-03T10:00:00Z')

test('a nudge sent from today\'s table is gone from the week table too', async ({ page }) => {
  await page.clock.install({ time: MORNING })
  await playedInLeagues(page, ['The Lads'])
  await page.goto('/leagues')
  await page.getByRole('link', { name: /The Lads/ }).click()

  // Both tables are loaded, and so both are kept, before the nudge.
  const today = page.getByRole('list', { name: /The Lads today/ })
  await expect(today.getByRole('button', { name: 'Nudge' })).toHaveCount(2)
  await page.getByRole('radio', { name: 'Week' }).click()
  const week = page.getByRole('list', { name: /The Lads this week/ })
  await expect(week.getByRole('button', { name: 'Nudge' })).toHaveCount(2)
  await page.getByRole('radio', { name: 'Today' }).click()

  await today.getByRole('listitem').filter({ hasText: 'Adam' }).getByRole('button', { name: 'Nudge' }).click()
  await expect(page.getByText('Nudged Adam.')).toBeVisible()
  await expect(today.getByRole('button', { name: 'Nudge' })).toHaveCount(1)

  // Leaving and coming back draws the week table from the copy kept before the nudge.
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('link', { name: /The Lads/ }).click()
  await page.getByRole('radio', { name: 'Week' }).click()
  await expect(week.getByRole('listitem')).toHaveCount(4)
  expect(await week.getByRole('listitem').filter({ hasText: 'Adam' }).getByRole('button', { name: 'Nudge' }).count()).toBe(0)
  await expect(week.getByRole('button', { name: 'Nudge' })).toHaveCount(1)
})

test('switching league on the answers screen swaps the answers and nothing else', async ({ page }) => {
  await playedInLeagues(page, ['The Lads', 'Work'])
  await page.getByText('Mates play now').click()
  await expect(page.getByText('The mates have played')).toBeVisible()
  await page.goto('/leagues')
  await page.getByRole('link', { name: /The Lads/ }).click()
  await page.getByRole('link', { name: 'Today\'s answers' }).click()
  await expect(page.getByRole('table')).toBeVisible()

  // The header and the league tabs are marked, to tell the same elements from new ones that look the same.
  await page.getByRole('heading', { name: 'Deadline day' }).evaluate(node => node.setAttribute('data-kept', ''))
  await page.getByRole('radiogroup', { name: 'League' }).evaluate(node => node.setAttribute('data-kept', ''))
  await recordFrames(page)
  await page.getByRole('radio', { name: 'Work' }).click()
  await expect(page.getByRole('radio', { name: 'Work' })).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByRole('table')).toBeVisible()

  await expect(page.locator('[data-kept]')).toHaveCount(2)
  const seen = await frames(page)
  expect(seen.length).toBeGreaterThan(1)
  expect(seen.filter(frame => frame.fullScreenLoading)).toEqual([])
  expect(seen.filter(frame => !frame.text.includes('Deadline day'))).toEqual([])
})

test('yesterday\'s table and answers are never drawn as today\'s', async ({ page }) => {
  await page.clock.install({ time: MORNING })
  await playedInLeagues(page, ['The Lads'])
  await page.getByText('Mates play now').click()
  await expect(page.getByText('The mates have played')).toBeVisible()
  await page.goto('/today')
  await expect(page.getByText('Deals done')).toBeVisible()
  await page.getByRole('link', { name: 'Leagues' }).click()
  await page.getByRole('link', { name: /The Lads/ }).click()
  await expect(page.getByText('Leads the day')).toBeVisible()
  await page.getByRole('link', { name: 'Today\'s answers' }).click()
  await expect(page.getByText(/Story 1 of/)).toBeVisible()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('link', { name: 'Profile' }).click()
  // Long enough for every screen's copy to be written to the phone.
  await page.clock.runFor(3000)

  // One in the morning: past midnight and the grace. Still in the app, with yesterday's copies in memory.
  await page.clock.fastForward('15:00:00')
  await recordFrames(page)
  const tour = async () => {
    await page.getByRole('link', { name: 'Leagues' }).click()
    await page.getByRole('link', { name: /The Lads/ }).click()
    await expect(page.getByRole('list', { name: /The Lads today/ }).getByRole('listitem')).toHaveCount(4)
    await page.getByRole('link', { name: 'Today\'s answers' }).click()
    await expect(page.getByText('Play today\'s five to see what your mates signed.')).toBeVisible()
    await page.getByRole('button', { name: 'Back' }).click()
    await page.getByRole('button', { name: 'Back' }).click()
    await page.getByRole('link', { name: 'Today', exact: true }).click()
    await expect(page.getByRole('link', { name: 'Play now' })).toBeVisible()
    const seen = await frames(page)
    expect(seen.filter(frame => /Leads the day|Story 1 of|Deals done/.test(frame.text)).map(frame => frame.text.slice(0, 200))).toEqual([])
  }
  await tour()
})

test('the app opened the next morning does not open on yesterday', async ({ page }) => {
  await page.clock.install({ time: MORNING })
  await playedInLeagues(page, ['The Lads'])
  await page.getByText('Mates play now').click()
  await expect(page.getByText('The mates have played')).toBeVisible()
  await page.goto('/today')
  await expect(page.getByText('Deals done')).toBeVisible()
  await page.getByRole('link', { name: 'Leagues' }).click()
  await expect(page.getByText(/4 of 4 played today/)).toBeVisible()
  await page.clock.runFor(3000)

  await page.clock.fastForward('15:00:00')
  await recordFrames(page)
  await page.goto('/today')
  await expect(page.getByRole('link', { name: 'Play now' })).toBeVisible()
  await page.getByRole('link', { name: 'Leagues' }).click()
  await expect(page.getByText('Nobody has played yet.')).toBeVisible()
  const seen = await frames(page)
  expect(seen.filter(frame => /Deals done|4 of 4 played/.test(frame.text)).map(frame => frame.text.slice(0, 200))).toEqual([])
})

test('a league\'s actions stay on screen while its table scrolls', async ({ page }) => {
  await playedInLeagues(page, ['The Lads'])
  // A short screen, so four rows are already more than fit: the same as twenty on a tall one.
  await page.setViewportSize({ width: 375, height: 420 })
  await page.goto('/leagues')
  await page.getByRole('link', { name: /The Lads/ }).click()
  await expect(page.getByRole('list', { name: /The Lads today/ }).getByRole('listitem')).toHaveCount(4)

  const actions = [
    page.getByRole('link', { name: 'Today\'s answers' }),
    page.getByRole('button', { name: 'Invite a mate' }),
    page.getByRole('button', { name: 'League settings' }),
  ]
  const places = () => Promise.all(actions.map(async action => (await action.boundingBox())!))
  const before = await places()
  for (const box of before) {
    expect(box.height).toBeGreaterThanOrEqual(44)
    expect(box.y + box.height).toBeLessThanOrEqual(420)
  }
  // One row: the three share a line, however narrow the screen.
  expect(new Set(before.map(box => box.y)).size).toBe(1)

  const main = page.getByRole('main')
  expect(await main.evaluate(node => node.scrollHeight > node.clientHeight)).toBe(true)
  await main.evaluate(node => node.scrollTo(0, node.scrollHeight))
  expect(await places()).toEqual(before)

  // Share is in the header on both league screens, and is not the invite.
  await expect(page.getByRole('banner').getByRole('button', { name: 'Share who\'s played' })).toBeVisible()
  await page.getByRole('button', { name: 'How today\'s table works' }).click()
  await expect(page.getByRole('dialog').getByText('Lowest spend wins the day.')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('radio', { name: 'Week' }).click()
  await page.getByRole('button', { name: 'How the week table works' }).click()
  await expect(page.getByRole('dialog').getByText(/A missed day counts as £250m/)).toBeVisible()
  await page.keyboard.press('Escape')

  // Members: anyone can invite from there too.
  await page.getByRole('button', { name: 'League settings' }).click()
  await page.getByRole('button', { name: 'Manage members' }).click()
  await page.getByRole('button', { name: 'Invite a mate' }).click()
  await expect(page.getByRole('dialog').getByRole('textbox', { name: 'Invite link' })).toHaveValue(/\/join\/the-lads-/)
})
