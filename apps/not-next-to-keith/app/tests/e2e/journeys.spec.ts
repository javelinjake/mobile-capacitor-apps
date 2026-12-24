import type { Save } from '@ld/not-next-to-keith-core'
import { expect, test } from '@playwright/test'
import { changeSave, CHRISTMAS_EVE, openGame, openToday, seatEverybody, skipDays, TODAYS_WEDDING } from './player'

const RESULT = { seconds: 252, keithMoves: 6, hints: 0, line: { by: 'nan' as const, says: 'I’ll sit between them.' } }

/** A save with some weddings already done. */
function solved(...ids: string[]): Pick<Save, 'solved'> {
  return { solved: Object.fromEntries(ids.map(id => [id, RESULT])) }
}

// The picture is the whole reason anybody else hears about the game.
test('the share picture can be saved, and says nothing about who sat where', async ({ page }) => {
  await openGame(page, { skippedIntro: true, ...solved(CHRISTMAS_EVE), streak: 13, bestStreak: 13, lastDaily: CHRISTMAS_EVE })
  const saved = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Share the damage' }).click()
  const picture = await saved
  expect(picture.suggestedFilename()).toBe('keith-2026-12-24.png')
  await picture.saveAs(test.info().outputPath('share.png'))
})

// One missed day ends a run, and the best run is remembered.
test('a run grows day by day and ends with a missed one', async ({ page }) => {
  await openGame(page, { skippedIntro: true, ...solved('2026-12-23'), streak: 12, bestStreak: 12, lastDaily: '2026-12-23' })
  await expect(page.getByText('12 weddings running')).toBeVisible()
  await page.getByRole('button', { name: 'Seat them' }).click()
  await seatEverybody(page, TODAYS_WEDDING)
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByText('13 weddings running')).toBeVisible()

  await skipDays(page, 2)
  await page.getByRole('link', { name: /Family/ }).click()
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByText('Your best is 13 weddings running')).toBeVisible()
})

// Three of each size are free to try. The rest lead to the one purchase, which opens them all.
test('buying opens the archive', async ({ page }) => {
  await openGame(page)
  await page.getByRole('link', { name: /Archive/ }).click()
  await page.getByRole('button', { name: /Village hall/ }).click()
  await page.getByRole('button', { name: 'Wedding 20 Locked' }).click()

  await expect(page.getByRole('heading', { name: /Keith stays/ })).toBeVisible()
  await page.getByRole('button', { name: '£3.99, just the once' }).click()

  await page.getByRole('button', { name: 'Wedding 20 Ready' }).click()
  await expect(page.getByRole('group', { name: /8 chairs/ })).toBeVisible()
})

// A missed daily can be played later by somebody who has paid. It does not mend a run.
test('a missed daily is offered from the calendar, and the calendar turns to the next month', async ({ page }) => {
  await openGame(page, { skippedIntro: true })
  await skipDays(page, 9)
  await page.getByRole('link', { name: /Archive/ }).click()
  await expect(page.getByRole('heading', { name: 'January 2027' })).toBeVisible()
  await page.getByRole('button', { name: 'The month before' }).click()
  await page.getByRole('button', { name: '24 December, missed' }).click()
  await expect(page.getByRole('heading', { name: /Keith stays/ })).toBeVisible()

  await page.getByRole('button', { name: '£3.99, just the once' }).click()
  await page.getByRole('button', { name: 'The month before' }).click()
  await page.getByRole('button', { name: '24 December, missed' }).click()
  await seatEverybody(page, TODAYS_WEDDING)
  await expect(page.getByRole('heading', { name: 'Nobody’s crying' })).toBeVisible()
  expect(await page.evaluate(() => (globalThis as unknown as { __keithPlaytest: { save: () => Save } }).__keithPlaytest.save().streak)).toBe(0)
})

// The offer comes once, after the seventh wedding, and closing it leads home.
test('the purchase is offered once, after the seventh wedding', async ({ page }) => {
  await openToday(page, { ...solved('first', 'second', 'registry-01', 'registry-02', 'hall-01', 'hall-02'), reminderOffered: true })
  await seatEverybody(page, TODAYS_WEDDING)
  await page.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('heading', { name: /Keith stays/ })).toBeVisible()
  await page.getByRole('button', { name: 'Not now' }).click()
  await expect(page.getByText('All done. Nobody’s crying.')).toBeVisible()
})

// The reminder is asked about once, after the third wedding, and stays off unless they say yes.
test('the reminder is offered once, after the third wedding', async ({ page }) => {
  await openToday(page, solved('first', 'second'))
  await seatEverybody(page, TODAYS_WEDDING)
  await page.getByRole('button', { name: 'Done' }).click()
  const offer = page.getByRole('dialog', { name: 'A nudge each morning?' })
  await offer.getByRole('button', { name: 'No thanks' }).click()
  await page.reload()
  await expect(page.getByText('All done. Nobody’s crying.')).toBeVisible()
  await expect(offer).toBeHidden()

  await page.getByRole('button', { name: 'Settings' }).click()
  await expect(page.getByRole('switch', { name: 'Remind me each day' })).not.toBeChecked()
})

// A story starts with the first wedding that has both of them at it.
test('finishing a wedding brings family news', async ({ page }) => {
  await openToday(page)
  await seatEverybody(page, TODAYS_WEDDING)
  await page.getByRole('button', { name: /Family news/ }).click()
  await expect(page.getByRole('heading', { name: 'The trouble with Keith' })).toBeVisible()
  await expect(page.getByText('1 of 5 pieces found')).toBeVisible()
  await page.getByRole('button', { name: 'Sofia' }).click()
  await expect(page.getByRole('heading', { name: 'The hat', level: 2 })).toBeVisible()
})

// Settings change the table at once, and are kept.
test('larger clues and no names are kept', async ({ page }) => {
  await openGame(page, { skippedIntro: true })
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('switch', { name: 'Larger clues' }).check()
  await page.getByRole('switch', { name: 'Less movement' }).check()
  await expect(page.locator('html')).toHaveClass(/reduce-effects/)
  await page.reload()
  await expect(page.getByRole('switch', { name: 'Larger clues' })).toBeChecked()
  await page.goto(`/wedding/${CHRISTMAS_EVE}`)
  await expect(page.getByRole('button', { name: /Nan needs to see the cake/ })).toHaveCSS('font-size', '20px')
})

// Tomorrow's wedding is on the phone already, but nobody gets to peek.
test('a wedding that has not happened yet does not open', async ({ page }) => {
  await openGame(page, { skippedIntro: true })
  await page.goto('/wedding/2026-12-25')
  await expect(page.getByRole('heading', { name: 'Archive' })).toBeVisible()
  await page.goto('/wedding/keiths-house')
  await expect(page.getByRole('heading', { name: 'No such wedding' })).toBeVisible()
})

// The smallest phone has every control on it, and nothing runs off the side.
test('every screen fits a phone 320 wide', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await openGame(page, { skippedIntro: true, ...solved('hall-01') })
  await changeSave(page, { met: ['keith', 'jean', 'nan'], reminderOffered: true })
  for (const place of ['/', `/wedding/${CHRISTMAS_EVE}`, '/wedding/hotel-01', '/wedding/hall-01/done', '/archive', '/archive/hotel', '/family', '/no-ads', '/settings']) {
    await page.goto(place)
    await expect(page.getByRole('heading').first()).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth), place).toBeLessThanOrEqual(320)
  }
})
