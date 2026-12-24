import { expect, test } from '@playwright/test'
import { card, changeSave, changeTerm, dragCard, finishMeeting, LEVEL, openDismissal, openGame, openMeeting, readSave, settled, vote } from './player'

// Tilting shows which meters would move and how much, but not which way. Letting go early changes nothing.
test('a card let go too soon goes back', async ({ page }) => {
  await openMeeting(page)
  await settled(page)
  const before = await readSave(page)
  await dragCard(page, 60)
  await expect(page.getByText('Keep going to approve')).toBeVisible()
  await expect(page.locator('[data-dot]').first()).toBeVisible()
  await page.mouse.up()
  await expect(page.locator('[data-dot]')).toHaveCount(0)
  expect((await readSave(page)).term!.count).toBe(before.term!.count)
})

// A nervous thumb could press twice. The second press must not vote on a motion nobody has read.
test('pressing twice votes once', async ({ page }) => {
  await openMeeting(page)
  await page.getByRole('button', { name: /^Approve/ }).dblclick()
  await expect(page.getByRole('heading', { name: 'May meeting, item 3 of 4' })).toBeVisible()
  expect((await readSave(page)).term!.count).toBe(2)
})

// The other way to play. Nothing on the card moves, and the buttons are all there is.
test('with buttons only, the card stays still', async ({ page }) => {
  await openMeeting(page)
  await page.goto('/settings')
  await page.getByRole('switch', { name: 'Buttons instead of swiping' }).check()
  await page.goto('/meeting')
  await expect(card(page)).toBeVisible()
  await settled(page)
  const still = await card(page).boundingBox()
  await dragCard(page, 150)
  expect(await card(page).boundingBox()).toEqual(still)
  await page.mouse.up()
  await vote(page, 'no')
  expect((await readSave(page)).term!.count).toBe(2)
})

// The summer edition comes out after the August minutes, and can be sent to somebody.
test('The Echo comes out after the August minutes, and can be shared', async ({ page }) => {
  await openMeeting(page)
  await changeTerm(page, { count: 12, meters: LEVEL })
  await finishMeeting(page)
  await page.getByRole('button', { name: 'See what The Echo made of it' }).click()
  await expect(page.getByText('Dabbling Echo')).toBeVisible()

  const saved = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Share' }).click()
  const picture = await saved
  expect(picture.suggestedFilename()).toMatch(/^dabbling-echo-.+\.png$/)
  await picture.saveAs(test.info().outputPath('echo.png'))

  await page.getByRole('button', { name: 'On to September' }).click()
  await expect(page.getByRole('heading', { name: 'September meeting, item 1 of 4' })).toBeVisible()
})

// A real ending, from a real vote: whatever is on the table, the ducks are one push from a majority.
test('a full meter ends the term and the ending is kept', async ({ page }) => {
  await openMeeting(page)
  await changeTerm(page, { current: 'lake', meters: { ...LEVEL, ducks: 99 } })
  await expect(card(page)).toHaveAttribute('data-motion', 'lake')
  await page.getByRole('button', { name: /^Approve/ }).click()
  await expect(page.getByRole('heading', { name: 'The ducks have a majority' })).toBeVisible()
  await expect(page.getByText('1 of 22')).toBeVisible()

  await page.getByRole('button', { name: 'Endings' }).click()
  await expect(page.getByText('1 of 22 found. The other 21 are worse.')).toBeVisible()
  await expect(page.getByText('Ducks full')).toBeVisible()
})

// The first term is free. The second is the one purchase, and buying it goes straight to a new meeting.
test('standing again leads to the ballot paper, and voting starts a new term', async ({ page }) => {
  await openDismissal(page)
  await page.getByRole('button', { name: 'Stand again' }).click()
  await expect(page.getByRole('heading', { name: 'Ballot paper' })).toBeVisible()
  await page.getByRole('button', { name: 'Keep the job, £2.99' }).click()
  await expect(page.getByRole('heading', { name: 'May meeting, item 1 of 4' })).toBeVisible()
  const { bought, term } = await readSave(page)
  expect(bought).toBe(true)
  expect(term).toMatchObject({ number: 2, facts: ['lake'] })

  // What the last chair left behind is read out at the first meeting.
  await finishMeeting(page)
  await expect(page.getByRole('heading', { name: 'Still in force from last time' })).toBeVisible()
})

// Saying no costs nothing: the endings, the regulars and the way back in are all still there.
test('not today goes home, and nothing is lost', async ({ page }) => {
  await openDismissal(page)
  await page.getByRole('button', { name: 'Stand again' }).click()
  await page.getByRole('button', { name: 'Not today' }).click()
  await expect(page.getByRole('link', { name: 'Endings 1 of 22' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Stand again/ })).toBeVisible()
  await page.getByRole('button', { name: 'See how it ended' }).click()
  await expect(page.getByRole('heading', { name: 'The ducks have a majority' })).toBeVisible()
})

// Clearing progress is not a way to another free term.
test('clearing progress asks first, and does not bring the free term back', async ({ page }) => {
  await openDismissal(page)
  await page.goto('/settings')
  await page.getByRole('button', { name: 'Clear all progress' }).click()
  await page.getByRole('button', { name: 'Clear it all' }).click()
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByRole('link', { name: 'Endings 0 of 22' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Stand again/ })).toBeVisible()
})

// Leaving a term half way is allowed once the game has been bought, but not by accident.
test('a new term half way through one asks first', async ({ page }) => {
  await openMeeting(page, { bought: true })
  await page.getByRole('button', { name: 'Leave the meeting' }).click()
  await page.getByRole('button', { name: 'Start a new term' }).click()
  const question = page.getByRole('dialog', { name: 'Walk out of this term?' })
  await question.getByRole('button', { name: 'Start a new term' }).click()
  await expect(page.getByRole('heading', { name: 'May meeting, item 1 of 4' })).toBeVisible()
  expect((await readSave(page)).term!.number).toBe(2)
})

// Tapping a regular lists what they've asked for. The phone's Back closes the list first.
test('a regular’s sheet lists what they have brought', async ({ page }) => {
  await openMeeting(page)
  await page.goto('/')
  await page.getByRole('link', { name: /^Regulars/ }).click()
  await page.getByRole('button', { name: /^Mr Rook/ }).click()
  await expect(page.getByRole('dialog', { name: 'Mr Rook' }).getByText('The new chair')).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Regulars' })).toBeVisible()
})

// Asked on the second launch, once, and off unless they say yes.
test('counting is asked about once, on the second launch', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Any Other Business' })).toBeVisible()
  const question = page.getByRole('dialog', { name: 'Can we count a few things?' })
  await expect(question).toHaveCount(0)
  await page.reload()
  await question.getByRole('button', { name: 'No, thanks' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Any Other Business' })).toBeVisible()
  await expect(question).toHaveCount(0)
  expect((await readSave(page)).settings.shareCounts).toBe(false)
})

// Settings change the meeting at once, and are kept.
test('large print, less movement and the changes are kept', async ({ page }) => {
  await openMeeting(page)
  await page.goto('/settings')
  for (const name of ['Large print', 'Less movement', 'Show how far meters moved'])
    await page.getByRole('switch', { name }).check()
  await expect(page.locator('html')).toHaveClass(/reduce-effects/)
  await page.goto('/meeting')
  await expect(card(page).locator('p').last()).toHaveCSS('font-size', '26px')
  await changeTerm(page, { current: 'lake', meters: LEVEL })
  await vote(page, 'yes')
  await expect(page.getByText(/^(?:up|down) \d+$/).first()).toBeVisible()
})

// If a page can't be drawn, there is a way home and the save is left alone.
test('a page that breaks has a way out', async ({ page }) => {
  await openMeeting(page)
  await changeTerm(page, { current: 'no-such-motion' })
  await expect(page.getByRole('heading', { name: 'Point of order' })).toBeVisible()
  await changeTerm(page, { current: 'lake' })
  await page.getByRole('button', { name: 'Back to the hall' }).click()
  await expect(page.getByRole('button', { name: /^Carry on/ })).toBeVisible()
})

// Somebody who loses signal while the game is still arriving can pick up where they were once it is back.
test('a page that never arrived opens after going home', async ({ page }) => {
  await page.route('**/MeetingPage*', request => request.abort())
  await openGame(page)
  await page.getByRole('button', { name: /^Start a new term/ }).click()
  await expect(page.getByRole('heading', { name: 'Point of order' })).toBeVisible()

  await page.unroute('**/MeetingPage*')
  await page.getByRole('button', { name: 'Back to the hall' }).click()
  await page.getByRole('button', { name: /^Carry on/ }).click()
  await expect(card(page)).toBeVisible()
})

// The game needs nothing from the network once it is open and has had a moment to finish arriving.
test('a whole meeting can be held offline', async ({ page, context }) => {
  await openGame(page)
  await page.waitForLoadState('networkidle')
  await context.setOffline(true)
  await page.getByRole('button', { name: /^Start a new term/ }).click()
  await vote(page, 'yes')
  await finishMeeting(page)
  await context.setOffline(false)
})

// The smallest phone has every word of a motion on its card, and nothing runs off the side.
test('every screen fits a phone 320 wide', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await openMeeting(page)
  await changeSave(page, { endings: ['ducks-majority', 'residents-empty'], regularsMet: ['gerald', 'featherstone', 'sandra'] })
  for (const place of ['/', '/meeting', '/endings', '/regulars', '/regulars/gerald', '/ballot', '/settings']) {
    await page.goto(place)
    await expect(page.getByRole('heading').first()).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth), place).toBeLessThanOrEqual(320)
  }
})
