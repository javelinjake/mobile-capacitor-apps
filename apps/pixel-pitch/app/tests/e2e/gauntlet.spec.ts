import type { Page } from '@playwright/test'
import { advanceClock, expect, foundClub, test } from './helpers'

// The Gauntlet on the mock api, with the page's clock under the test's control: the window kicks off by itself, a
// match plays for its length and is finished on the clock, a moment left alone lapses, three matches without a win
// stop auto-play, and a new week starts again with the rungs paying.

/** Moves the page's clock on a second at a time, so each timer the app sets after a render gets its turn. */
async function tick(page: Page, seconds: number) {
  for (let second = 0; second < seconds; second++)
    await page.clock.runFor(1000)
}

/** Lets the clock run until `done` is visible, a second at a time, up to `limit` seconds. */
async function runUntil(page: Page, done: () => Promise<boolean>, limit = 200) {
  for (let second = 0; second < limit; second++) {
    if (await done())
      return
    await page.clock.runFor(1000)
  }
  throw new Error('Waited too long.')
}

/** The mock club moved up into the Gauntlet's league. */
async function intoGauntletLeague(page: Page) {
  await page.evaluate(() => {
    const store = [sessionStorage, localStorage].find(entry => Object.keys(entry).some(key => key.startsWith('pp-mock-club:')))!
    const key = Object.keys(store).find(entry => entry.startsWith('pp-mock-club:'))!
    const saved = JSON.parse(store.getItem(key)!)
    saved.club.state.league.tier = Math.max(2, saved.club.state.league.tier)
    store.setItem(key, JSON.stringify(saved))
  })
}

/** Puts the club's Mixed run this week far up the ladder, where every opponent is far too strong. */
async function farUp(page: Page, rung: number) {
  await page.evaluate((at) => {
    const store = [sessionStorage, localStorage].find(entry => Object.keys(entry).some(key => key.startsWith('pp-mock-gauntlet:')))!
    const key = Object.keys(store).find(entry => entry.startsWith('pp-mock-gauntlet:'))!
    const runs = JSON.parse(store.getItem(key)!) as Record<string, { rung: number, ladder: string, match: unknown }>
    for (const run of Object.values(runs)) {
      if (run.ladder === 'mixed') {
        run.rung = at
        run.match = null
      }
    }
    store.setItem(key, JSON.stringify(runs))
  }, rung)
}

test.describe('The Gauntlet @game', () => {
  test('climbs on auto-play, lets a moment go, gets stuck, and starts again next week', async ({ page }) => {
    // Six whole matches on the page's clock: a few minutes, so once (on the phone) rather than on every device.
    test.skip(test.info().project.name !== 'phone', 'The loop is the same on every device; the layouts are checked elsewhere.')
    test.setTimeout(300_000)
    await page.clock.install()
    await foundClub(page)
    await intoGauntletLeague(page)
    await page.goto('/club')
    await page.getByRole('navigation', { name: 'More to do' }).getByRole('link', { name: /^The Gauntlet/ }).click()
    await expect(page.getByRole('region', { name: 'This week' })).toBeVisible()
    await page.getByRole('link', { name: 'Mixed ladder' }).click()
    await expect(page.getByText('Mixed · rung 1')).toBeVisible()
    await page.getByRole('button', { name: 'Start this week' }).click()
    await expect(page.getByRole('timer')).toHaveText(/Kick-off in \d+s/)

    // Three rungs on auto-play: the window kicks off by itself, and the first moment is let go.
    const result = page.getByRole('region', { name: 'Match result' })
    let letOne = false
    for (let cleared = 0; cleared < 3;) {
      await runUntil(page, async () => {
        const moment = page.getByRole('dialog', { name: 'Gauntlet moment' })
        if (!letOne && await moment.isVisible()) {
          await moment.getByRole('button', { name: 'Let it play' }).click()
          letOne = true
        }
        return result.isVisible()
      })
      if (await result.getByText(/cleared/).isVisible())
        cleared++
      await tick(page, 5)
    }
    expect(letOne).toBe(true)
    await expect(page.getByText(/Mixed · rung [4-9]/)).toBeVisible()
    await page.screenshot({ path: 'test-results/gauntlet-climbing.png' })

    // Far up the ladder every match is lost: after three, auto-play stops on the stuck screen.
    await page.getByRole('button', { name: /Stop/ }).first().click()
    await farUp(page, 30)
    await page.reload()
    await page.getByRole('button', { name: 'Play on auto' }).click()
    const stuck = page.getByRole('region', { name: 'Stuck' })
    await runUntil(page, () => stuck.isVisible(), 600)
    await expect(stuck).toContainText('Stuck on rung 30')
    // The Tactics Room is on the grounds tab, and opens in a later league than the Gauntlet: the stuck screen says which.
    await expect(stuck.getByRole('link', { name: 'Tactics Room' })).toHaveAttribute('href', '/stadium?tab=grounds')
    await expect(stuck).toContainText('The Tactics Room opens in')
    await page.screenshot({ path: 'test-results/gauntlet-stuck.png' })

    // Next week: a new run, part-way up (half of last week's best), with its rungs paying again.
    await advanceClock(page, 7 * 24 * 60 * 60 * 1000)
    await page.goto('/gauntlet')
    await expect(page.getByRole('link', { name: 'Mixed ladder' })).toContainText(/Starts at rung \d+ \(half of last week's best\)/)
    await page.getByRole('link', { name: 'Mixed ladder' }).click()
    await expect(page.getByRole('region', { name: 'Ladder' })).toContainText('Win it for')
    await expect(page.getByText('Not on the table yet')).toBeVisible()
  })

  test('resumes a match from the Gauntlet screen, and shows its result once when the answer is lost', async ({ page }) => {
    test.skip(test.info().project.name !== 'phone', 'Clock-driven: once, on the phone.')
    test.setTimeout(180_000)
    await page.clock.install()
    await openMixed(page)
    await page.getByRole('button', { name: 'Start this week' }).click()
    await page.getByRole('button', { name: 'Kick off now' }).click()
    await expect(page.getByRole('region', { name: 'Scoreboard' })).toBeVisible()

    // One ladder at a time: the Gauntlet screen goes back to the match being played.
    await page.getByRole('link', { name: 'Back to the Gauntlet' }).click()
    await page.getByRole('link', { name: 'Resume Mixed' }).click()
    await expect(page.getByRole('region', { name: 'Scoreboard' })).toBeVisible()

    // The finish is saved but its answer never arrives: the app sends it again with the same key and shows the result.
    await page.evaluate(() => window.__pixelPitchFaults!.loseNextGauntletFinish())
    const result = page.getByRole('region', { name: 'Match result' })
    await runUntil(page, async () => {
      const moment = page.getByRole('dialog', { name: 'Gauntlet moment' })
      if (await moment.isVisible())
        await moment.getByRole('button', { name: 'Let it play' }).click()
      return result.isVisible()
    })
    await expect(result).toContainText(/Won|Drew|Lost/)
    const run = await mixedRun(page)
    expect(run).toMatchObject({ played: 1, match: null })
    expect(run.last).toBeTruthy()
  })

  test('finds the match a kick-off started when its answer is lost, and starts no second one', async ({ page }) => {
    test.skip(test.info().project.name !== 'phone', 'Once, on the phone.')
    await openMixed(page)
    await page.evaluate(() => window.__pixelPitchFaults!.loseNextGauntletKickOff())
    await page.getByRole('button', { name: 'Start this week' }).click()
    await page.getByRole('button', { name: 'Kick off now' }).click()
    // The ladder is read again, and the match that kick-off started is the one shown.
    await expect(page.getByRole('region', { name: 'Scoreboard' })).toBeVisible()
    const run = await mixedRun(page)
    expect(run).toMatchObject({ played: 0, match: { id: expect.stringMatching(/:mixed:0$/) } })
  })

  test('starts nothing while the app is put away, and waits for a tap on return', async ({ page }) => {
    test.skip(test.info().project.name !== 'phone', 'Clock-driven: once, on the phone.')
    test.setTimeout(120_000)
    await page.clock.install()
    await openMixed(page)
    const scoreboard = page.getByRole('region', { name: 'Scoreboard' })
    const start = page.getByRole('button', { name: /Start this week|Play on auto/ })

    // Put away during the window: it is cancelled, and coming back does not start it again.
    await start.click()
    await expect(page.getByRole('timer')).toHaveText(/Kick-off in \d+s/)
    await setVisibility(page, 'hidden', true)
    await tick(page, 13)
    await expect(scoreboard).toBeHidden()
    await setVisibility(page, 'visible', true)
    await tick(page, 13)
    await expect(scoreboard).toBeHidden()
    await expect(start).toBeVisible()

    // Hidden with no word of it (a late timer on a phone asleep): the window still does not kick off.
    await start.click()
    await expect(page.getByRole('timer')).toHaveText(/Kick-off in \d+s/)
    await setVisibility(page, 'hidden', false)
    await tick(page, 13)
    await expect(scoreboard).toBeHidden()
    await setVisibility(page, 'visible', false)
    await expect(start).toBeVisible()
  })

  test('plays a match in real time: the report cannot be tapped through, and says when full time is', async ({ page }) => {
    test.skip(test.info().project.name !== 'phone', 'Once, on the phone.')
    await openMixed(page)
    await page.getByRole('button', { name: 'Start this week' }).click()
    await page.getByRole('button', { name: 'Kick off now' }).click()
    await expect(page.getByLabel('Live moment')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Next moment' })).toHaveCount(0)
    await expect(page.getByText(/^Played in real time\. Full time in \d+:\d\d$/)).toBeVisible()
  })

  test('offers the moment at its minute when the report is read by hand (reduced motion)', async ({ page }) => {
    test.skip(test.info().project.name !== 'phone', 'Clock-driven: once, on the phone.')
    test.setTimeout(180_000)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.clock.install()
    await openMixed(page)
    await page.getByRole('button', { name: 'Start this week' }).click()
    await page.getByRole('button', { name: 'Kick off now' }).click()
    // The report waits for Next, which is never pressed: the moment comes anyway, before the result.
    await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeVisible()
    const moment = page.getByRole('dialog', { name: 'Gauntlet moment' })
    const result = page.getByRole('region', { name: 'Match result' })
    await runUntil(page, async () => (await moment.isVisible()) || result.isVisible())
    await expect(moment).toBeVisible()
    await moment.getByRole('button', { name: 'Let it play' }).click()
    await runUntil(page, () => result.isVisible())
  })

  test('settles a match kicked off before Monday midnight as last week\'s, then offers this week', async ({ page }) => {
    test.skip(test.info().project.name !== 'phone', 'Clock-driven: once, on the phone.')
    test.setTimeout(180_000)
    const monday = Date.UTC(2027, 0, 11)
    await page.clock.install({ time: monday - 3 * 60 * 1000 })
    await openMixed(page)
    await page.clock.runFor(monday - 30_000 - await page.evaluate(() => Date.now()))
    await page.getByRole('button', { name: 'Start this week' }).click()
    await page.getByRole('button', { name: 'Kick off now' }).click()
    await expect(page.getByRole('region', { name: 'Scoreboard' })).toBeVisible()

    // Past midnight, the app opened again: it has forgotten the match, and finds it on last week's run.
    await tick(page, 35)
    await page.reload()
    const result = page.getByRole('region', { name: 'Match result' })
    await runUntil(page, async () => {
      const moment = page.getByRole('dialog', { name: 'Gauntlet moment' })
      if (await moment.isVisible())
        await moment.getByRole('button', { name: 'Let it play' }).click()
      return result.isVisible()
    })
    await expect(result).toContainText('Last week’s match')
    await result.getByRole('button', { name: 'Play this week’s ladder' }).click()
    await expect(page.getByRole('timer')).toContainText('Kick-off in')
  })

  test('shows the new week when Monday comes, without a reload', async ({ page }) => {
    test.skip(test.info().project.name !== 'phone', 'Clock-driven: once, on the phone.')
    test.setTimeout(180_000)
    // Sunday evening in January (UK time is UTC then): the week ends at midnight.
    const monday = Date.UTC(2027, 0, 11)
    await page.clock.install({ time: monday - 6 * 60 * 1000 })
    await openMixed(page)
    await page.goto('/gauntlet')
    const week = page.getByRole('region', { name: 'This week' })
    await expect(week).toBeVisible()
    const sunday = (await week.locator('.font-display').first().textContent())!
    const left = monday - await page.evaluate(() => Date.now())
    expect(left).toBeGreaterThan(0)
    await page.clock.runFor(left - 2000)
    await tick(page, 8)
    await expect(week.locator('.font-display').first()).not.toHaveText(sunday)
    await expect(week).not.toContainText('Resets in Now')
  })
})

/** Hides or shows the page as a phone putting the app away would, with or without the event that says so. */
async function setVisibility(page: Page, state: 'hidden' | 'visible', announce: boolean) {
  await page.evaluate(({ state, announce }) => {
    Object.defineProperty(document, 'visibilityState', { value: state, configurable: true })
    Object.defineProperty(document, 'hidden', { value: state === 'hidden', configurable: true })
    if (announce)
      document.dispatchEvent(new Event('visibilitychange'))
  }, { state, announce })
}

/** A new club in the Gauntlet's league, on the Mixed ladder. */
async function openMixed(page: Page) {
  await foundClub(page)
  await intoGauntletLeague(page)
  await page.goto('/gauntlet/mixed')
  await expect(page.getByText('Mixed · rung 1')).toBeVisible()
}

/** The club's Mixed run this week, as the mock has saved it. */
async function mixedRun(page: Page) {
  return page.evaluate(() => {
    const store = [sessionStorage, localStorage].find(entry => Object.keys(entry).some(key => key.startsWith('pp-mock-gauntlet:')))!
    const key = Object.keys(store).find(entry => entry.startsWith('pp-mock-gauntlet:'))!
    const runs = Object.values(JSON.parse(store.getItem(key)!) as Record<string, { ladder: string, played: number, match: unknown, last?: unknown }>)
    return runs.find(run => run.ladder === 'mixed')!
  })
}

test.describe('The Gauntlet\'s first visit', () => {
  test.use({ screenIntros: true })

  test('says what it is, and that its matches play in real time and cannot be skipped', async ({ page }) => {
    test.skip(test.info().project.name !== 'phone', 'Once, on the phone.')
    await foundClub(page)
    await intoGauntletLeague(page)
    await page.goto('/gauntlet')
    const intro = page.getByRole('dialog', { name: 'The Gauntlet' })
    await expect(intro).toContainText('cannot be skipped')
    await intro.getByRole('button', { name: 'See more' }).click()
    await expect(intro.getByRole('heading', { name: 'Real time' })).toBeVisible()
    await intro.getByRole('button', { name: 'Got it' }).click()
    await page.reload()
    await expect(page.getByRole('dialog', { name: 'The Gauntlet' })).toHaveCount(0)
  })
})
