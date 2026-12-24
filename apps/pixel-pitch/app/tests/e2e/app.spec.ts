import type { Page } from '@playwright/test'
import { advanceClock, expect, foundClub, guest, HOUR, kickOff, letDebutPlay, tab, test, weakDevice } from './helpers'

test.describe('App smoke @smoke', () => {
  test('login screen renders', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  })

  test('has a mobile viewport meta with safe-area support', async ({ page }) => {
    await page.goto('/login')
    const viewport = await page.locator('meta[name="viewport"]').getAttribute('content')
    expect(viewport).toContain('viewport-fit=cover')
  })

  test('a first launch needs no sign-in: it goes straight to founding a club', async ({ page }) => {
    await page.goto('/club')
    await expect(page).toHaveURL(/\/onboarding/)
    await expect(page.getByRole('link', { name: 'Sign in to the cloud' })).toBeVisible()
  })
})

test.describe('First session @game', () => {
  test('a new player founds a club, gets a penalty to win the first match, and a fielded squad', { tag: '@smoke' }, async ({ page }) => {
    await guest(page)
    await page.getByLabel('Club name').fill('Harbour Town')
    await page.getByRole('button', { name: 'Found the club' }).click()

    await expect(page).toHaveURL(/\/match\/-1\?debut=1/)
    // Before the first match: what it is, and a clear button to start it.
    await expect(page.getByText(/five-a-side/)).toBeVisible()
    await kickOff(page)
    await expect(page.getByText('Friendly · no league points')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Next moment' })).toBeVisible()
    // Skipping still stops at the penalty: level, it is the player's to win, with no clock running.
    await page.getByRole('button', { name: 'Skip to full time' }).click()
    const moment = page.getByRole('region', { name: 'Live moment' })
    await expect(moment.getByText(/Penalty to Harbour Town! Score it and you win your first match\./)).toBeVisible()
    await expect(moment.getByRole('button', { name: 'Take the penalty' })).toBeVisible()
    await page.waitForTimeout(1500)
    await expect(moment).toBeVisible()
    await moment.getByRole('button', { name: 'Let it play' }).click()
    await expect(page.getByRole('img', { name: 'draw' })).toBeVisible()
    // Who scored, and the way on pinned to the bottom of the screen.
    await expect(page.getByLabel('Scorers')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Meet your squad' })).toBeInViewport()
    await page.getByRole('button', { name: 'Meet your squad' }).click()

    await expect(page).toHaveURL(/\/squad/)
    await expect(page.getByRole('heading', { name: 'Your squad' })).toBeVisible()
    await page.getByRole('button', { name: 'Got it' }).click()
    await expect(page.getByRole('button', { name: /^(GK|DEF|MID|FWD): .+rated \d+/ })).toHaveCount(5)
    await expect(page.getByText(/^Win \d+% · Draw \d+% · Loss \d+%$/)).toBeVisible()
    // The squad is longer than the screen: the tab bar and Auto-pick stay on screen while it scrolls.
    await expect(page.getByRole('navigation', { name: 'Primary' })).toBeInViewport()
    await page.getByRole('button', { name: /^GK: / }).scrollIntoViewIfNeeded()
    await expect(page.getByRole('navigation', { name: 'Primary' })).toBeInViewport()
    await expect(page.getByRole('button', { name: 'Auto-pick best' })).toBeInViewport()
  })

  test('a weak phone gets the same paced report, not an instant one', async ({ page }) => {
    await weakDevice(page)
    await guest(page)
    await page.getByRole('button', { name: 'Found the club' }).click()
    await expect(page).toHaveURL(/\/match\/-1/)
    await kickOff(page)
    await expect(page.getByRole('button', { name: 'Next moment' })).toBeVisible()
    await letDebutPlay(page)
    await expect(page.getByRole('img', { name: 'draw' })).toBeVisible()
    await page.getByRole('button', { name: 'Meet your squad' }).click()
    await expect(page).toHaveURL(/\/squad/)
  })

  test('the written report plays a moment at a time on its own, and a few taps take it to the final score', async ({ page }) => {
    test.setTimeout(60_000)
    await guest(page)
    await page.getByRole('button', { name: 'Found the club' }).click()
    await kickOff(page)
    const card = page.getByRole('button', { name: 'Next moment' })
    const earlier = page.getByRole('list', { name: 'Match so far' }).getByRole('listitem')

    // It starts with the kick-off, big, and moves on by itself to the first chance.
    await expect(card).toContainText(/underway|whistle|kick-off|five a side|Here we go|no room to hide|tempo/i)
    await expect(earlier.first()).toBeVisible({ timeout: 12_000 })
    // There is no pitch view: the written report is the match.
    await expect(page.getByRole('tab', { name: 'Pitch' })).toHaveCount(0)

    // Tapping goes on sooner: a whole match in a few taps, ending on the result and the whole report. The moment
    // opens over the report, which waits under it.
    const moment = page.getByRole('dialog', { name: 'Live moment' })
    // A tap can land as the moment opens over it: then the loop looks again rather than waiting on a covered button.
    for (let taps = 0; taps < 40 && await card.isVisible() && !await moment.isVisible(); taps++)
      await card.click({ timeout: 1500 }).catch(() => {})
    // The report stops at the first match's penalty, then goes on: a few more taps to full time.
    await page.getByRole('region', { name: 'Live moment' }).getByRole('button', { name: 'Let it play' }).click()
    for (let taps = 0; taps < 40 && await card.isVisible(); taps++)
      await card.click()
    await expect(page.getByRole('img', { name: 'draw' })).toBeVisible()
    const report = page.getByRole('list', { name: 'Match report' }).getByRole('listitem')
    // A short read: the kick-off, a handful of chances (every goal is kept, so a big win runs longer), a little colour,
    // half-time and full-time.
    const [ours, theirs] = (await page.getByRole('region', { name: 'Scoreboard' }).textContent() ?? '').match(/(\d+)–(\d+)/)!.slice(1).map(Number)
    expect(await report.count()).toBeGreaterThan(2)
    expect(await report.count()).toBeLessThanOrEqual(Math.max(6, ours + theirs) + 5)
  })

  test('the first match offers replays as it goes, before its penalty, and says nothing more once skipped', async ({ page }) => {
    // Counts every sound effect the page starts.
    await page.addInitScript(() => {
      const start = AudioBufferSourceNode.prototype.start
      ;(window as unknown as { sounds: number }).sounds = 0
      AudioBufferSourceNode.prototype.start = function (...args: Parameters<typeof start>) {
        (window as unknown as { sounds: number }).sounds++
        return start.apply(this, args)
      }
    })
    await page.clock.install()
    await guest(page)
    await page.getByRole('button', { name: 'Found the club' }).click()
    await kickOff(page)
    const card = page.getByRole('button', { name: 'Next moment' })
    const replay = page.getByRole('button', { name: /^Watch replay/ })
    for (let taps = 0; taps < 20 && !(await replay.isVisible()); taps++)
      await card.click()
    await expect(replay).toBeVisible()
    await expect(page.getByRole('region', { name: 'Live moment' })).toHaveCount(0)

    await letDebutPlay(page)
    await expect(page.getByRole('button', { name: 'Meet your squad' })).toBeVisible()
    const sounds = () => page.evaluate(() => (window as unknown as { sounds: number }).sounds)
    await page.clock.runFor(2000)
    const after = await sounds()
    // The rest of the match's time goes by: the report behind the result must not play on.
    for (let second = 0; second < 60; second++)
      await page.clock.runFor(1000)
    await page.waitForTimeout(500)
    expect(after).toBeGreaterThan(0)
    expect(await sounds()).toBe(after)
  })

  test('a goal is shown as a setup and then its outcome, with the score changing at the outcome', async ({ page }) => {
    await guest(page)
    await page.getByRole('button', { name: 'Found the club' }).click()
    await kickOff(page)
    const card = page.getByRole('button', { name: 'Next moment' })
    const scoreline = page.locator('main [aria-live="polite"]')
    // The debut is level with a goal each side or more: tap until a chance, and the score must not have moved yet.
    for (let taps = 0; taps < 12; taps++) {
      await card.click()
      if (await page.getByText('Chance', { exact: true }).isVisible())
        break
    }
    await expect(page.getByText('Chance', { exact: true })).toBeVisible()
    const before = await scoreline.textContent()
    await card.click()
    await expect(page.getByText(/^(Goal|Saved|Missed)$/)).toBeVisible()
    if (await page.getByText('Goal', { exact: true }).isVisible())
      await expect(scoreline).not.toHaveText(before!)
  })

  test('with reduced motion the report never moves on by itself: Next steps through it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await guest(page)
    await page.getByRole('button', { name: 'Found the club' }).click()
    await kickOff(page)
    const next = page.getByRole('button', { name: 'Next', exact: true })
    await expect(next).toBeVisible()
    await page.waitForTimeout(3500)
    await expect(page.getByRole('list', { name: 'Match so far' }).getByRole('listitem')).toHaveCount(0)
    const moment = page.getByRole('dialog', { name: 'Live moment' })
    // A tap can land as the moment opens over it: then the loop looks again rather than waiting on a covered button.
    for (let taps = 0; taps < 40 && await next.isVisible() && !await moment.isVisible(); taps++)
      await next.click({ timeout: 1500 }).catch(() => {})
    // The report stops at the first match's penalty, and after it still waits for Next.
    await page.getByRole('region', { name: 'Live moment' }).getByRole('button', { name: 'Let it play' }).click()
    for (let taps = 0; taps < 40 && await next.isVisible(); taps++)
      await next.click()
    await expect(page.getByRole('img', { name: 'draw' })).toBeVisible()
  })

  test('the formation changes the lineup, the odds and the hint', async ({ page }) => {
    await foundClub(page)
    const odds = page.getByText(/^Win \d+% · Draw \d+% · Loss \d+%$/)
    const before = await odds.textContent()
    await page.getByRole('radio', { name: /Wall/ }).click()
    await expect(page.getByRole('radio', { name: /Wall/ })).toHaveAttribute('aria-checked', 'true')
    await expect(odds).not.toHaveText(before!)
    await expect(page.getByRole('button', { name: /^Switch to .+ with your best five/ }).or(page.getByText(/is your best formation against them\.$/))).toBeVisible()
  })

  test('a slot can be refilled from the squad sheet', async ({ page }) => {
    await foundClub(page)
    await page.getByRole('button', { name: /^GK: / }).click()
    const sheet = page.getByRole('dialog', { name: 'Pick a GK' })
    await expect(sheet).toBeVisible()
    await sheet.getByRole('button', { name: 'Leave this slot empty' }).click()
    await expect(page.getByRole('button', { name: 'GK: empty' })).toBeVisible()
    await page.getByRole('button', { name: 'Auto-pick' }).click()
    await expect(page.getByRole('button', { name: /^GK: .+rated/ })).toBeVisible()
  })
})

test.describe('Packs @game', () => {
  /** Founds a club and lets twelve hours pass, so the shelf is full: three packs. */
  async function withPacks(page: Page) {
    await foundClub(page)
    await advanceClock(page, 12 * HOUR + 60_000)
    await page.goto('/packs')
    await expect(page.getByLabel('3 of 3 packs')).toBeVisible()
  }

  async function flipAll(page: Page) {
    await page.getByRole('button', { name: 'Tear open the pack' }).click()
    for (let card = 0; card < 3; card++) {
      await page.getByRole('button', { name: 'Turn the card over' }).click()
      await expect(page.getByRole('button', { name: 'Next player' })).toBeVisible()
      await (card < 2 ? page.getByRole('button', { name: 'Next', exact: true }) : page.getByRole('button', { name: 'Sign or sell' })).click()
    }
  }

  test('open a pack from the shelf, turn each card over, sign two and sell one', { tag: '@smoke' }, async ({ page }) => {
    await withPacks(page)
    await page.getByRole('button', { name: 'Open a pack' }).click()
    await expect(page.getByRole('dialog', { name: 'Open pack' })).toBeVisible()
    await flipAll(page)

    await expect(page.getByRole('heading', { name: 'Your new players' })).toBeVisible()
    const groups = page.getByRole('radiogroup', { name: /: sign or sell$/ })
    await expect(groups).toHaveCount(3)
    await groups.first().getByRole('radio', { name: /^Sell/ }).click()
    // Two signed: each a new bench place, or a spare copy if the club already has them (copies take no place).
    await expect(page.getByText(/Bench after signing: [0-2]\/60/)).toBeVisible()
    await page.getByRole('button', { name: 'Done', exact: true }).click()

    await expect(page.getByRole('dialog', { name: 'Open pack' })).toBeHidden()
    await expect(page.getByLabel('2 of 3 packs')).toBeVisible()
    await tab(page, 'Squad').click()
    await expect(page.getByRole('button', { name: /^Players \(([567])\)$/ })).toBeVisible()
  })

  test('the daily free pack is first on the screen and opens in one tap', async ({ page }) => {
    await foundClub(page)
    await page.goto('/packs')
    const daily = page.getByRole('region', { name: 'Daily free pack' })
    await daily.getByRole('button', { name: 'Open your free pack' }).click()
    await expect(page.getByRole('button', { name: 'Tear open the pack' })).toBeVisible()
    await page.getByRole('button', { name: 'Later' }).click()
    await expect(daily).toHaveCount(0)
  })

  test('a pack left half-opened is still waiting afterwards', async ({ page }) => {
    await withPacks(page)
    await page.getByRole('button', { name: 'Open a pack' }).click()
    await page.getByRole('button', { name: 'Later' }).click()
    await expect(page.getByText('A pack is waiting for you')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Open a pack' })).toBeDisabled()
    await page.reload()
    await page.getByRole('button', { name: 'Open it' }).click()
    await expect(page.getByRole('dialog', { name: 'Open pack' })).toBeVisible()
  })

  test('shows the odds before every rip, and the Star guarantee', async ({ page }) => {
    await withPacks(page)
    // Behind the ⓘ by Your packs. (Player offers show their players instead, and say they have no odds.)
    await page.getByRole('button', { name: 'Pack odds' }).click()
    const odds = page.getByRole('dialog', { name: /^Odds in / })
    await expect(odds.getByText('Grassroots')).toBeVisible()
    await expect(odds.getByText('Legend', { exact: true })).toBeVisible()
    await expect(odds.getByText(/guaranteed within 40 players/)).toBeVisible()
    await expect(odds.getByText(/Player offers in the shop are not packs/)).toBeVisible()
  })

  test('today\'s offer shows its players first, costs coins, one a day, signs them without a pack to open, and position offers need tokens', async ({ page }) => {
    await foundClub(page)
    await advanceClock(page, 2 * 24 * HOUR)
    await page.goto('/packs')
    // Nothing bought is a surprise: the three players are on show before the buy.
    const offer = page.getByRole('list', { name: 'In today\'s offer' })
    await expect(offer.getByRole('listitem')).toHaveCount(3)
    // The screen draws from the cached club first, then the one caught up to the new day, whose offer is new: read the
    // names once two looks agree.
    const names = async () => (await offer.getByRole('listitem').allInnerTexts()).map(text => text.split('\n')[0].trim())
    let last = ''
    await expect.poll(async () => {
      const now = (await names()).join('|')
      const settled = now === last && !now.startsWith('|')
      last = now
      return settled
    }, { intervals: [400] }).toBe(true)
    const shown = await names()
    const buy = page.getByRole('button', { name: /^Sign these three for 2,000 coins$/ })
    await expect(buy).toBeEnabled()
    await expect(page.getByRole('region', { name: 'Player offers' }).getByText(/^1 left today/)).toBeVisible()
    await buy.click()
    // No pack to tear open: straight to signing the three that were shown.
    await expect(page.getByRole('heading', { name: 'Your new players' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Tear open the pack' })).toHaveCount(0)
    const reveal = page.getByRole('dialog', { name: 'Open pack' })
    for (const name of shown)
      await expect(reveal.getByRole('img', { name: new RegExp(`^${name},`) }).first()).toBeVisible()
    await page.getByRole('button', { name: 'Done', exact: true }).click()
    await expect(page.getByRole('region', { name: 'Player offers' }).getByText(/None left today/)).toBeVisible()
    await expect(page.getByRole('list', { name: 'Three forwards' }).getByRole('listitem')).toHaveCount(3)
    await expect(page.getByRole('button', { name: /^Sign these three forwards for/ })).toBeDisabled()
  })
})

test.describe('Goals, Pass and album @game', () => {
  test('three goals a day, a free pack each day, and a login calendar that moves on each day', async ({ page }) => {
    await foundClub(page)
    await page.goto('/goals')
    const goals = page.getByRole('region', { name: 'Daily goals' })
    await expect(goals.getByRole('listitem')).toHaveCount(3)
    // A goal not yet done goes to where it is done, instead of a Claim button that does nothing.
    await expect(goals.getByRole('button', { name: 'Claim' })).toHaveCount(0)
    await expect(goals.getByRole('link', { name: /›$/ })).toHaveCount(3)

    // The free pack is on the Packs screen, and opens straight away.
    await page.goto('/packs')
    await page.getByRole('button', { name: 'Open your free pack' }).click()
    await expect(page.getByRole('button', { name: 'Tear open the pack' })).toBeVisible()
    await page.getByRole('button', { name: 'Later' }).click()
    await expect(page.getByRole('region', { name: 'Daily free pack' })).toHaveCount(0)
    await page.goto('/goals')
    await page.getByRole('button', { name: /^Claim day 1/ }).click()
    await expect(page.getByRole('button', { name: /Claimed today/ })).toBeDisabled()
    await expect(page.getByLabel('Day 1, claimed')).toBeVisible()

    // The free pack was opened and left for later, so it is the one waiting.
    await page.goto('/packs')
    await expect(page.getByText('A pack is waiting for you')).toBeVisible()

    await advanceClock(page, 24 * HOUR + 60_000)
    await page.goto('/packs')
    await expect(page.getByRole('button', { name: 'Open your free pack' })).toBeVisible()
    await page.goto('/goals')
    await expect(page.getByRole('button', { name: /^Claim day 2/ })).toBeEnabled()
    await page.getByRole('button', { name: /^Claim day 2/ }).click()
    await expect(page.getByLabel('Day 2, claimed')).toBeVisible()
  })

  test('the League Pass fills with XP from matches, and its premium track needs the Pass', async ({ page }) => {
    await foundClub(page)
    // 56 matches (the most one catch-up plays) at 2 XP, and a bit more for each win, is over a tier.
    await advanceClock(page, 7 * 24 * HOUR)
    // Tiers reached and not claimed show on the Goals screen's League Pass card, beside its link.
    await page.goto('/goals')
    const passCard = page.getByRole('link', { name: 'League Pass' })
    await expect(passCard.getByLabel(/^\d+ rewards? to claim$/)).toBeVisible()
    await expect(passCard.getByText('Claim ›')).toBeVisible()
    await passCard.click()
    await expect(page).toHaveURL(/\/pass$/)
    await expect(page.getByText(/^Tier [1-9]\d? \/ 30$/)).toBeVisible()
    // The tiers with something to claim and the next few, then all of them on a tap.
    const tiers = page.getByRole('list', { name: 'Tiers' }).getByRole('listitem')
    await expect(tiers.first()).toBeVisible()
    expect(await tiers.count()).toBeLessThan(15)
    await page.getByRole('button', { name: 'All 30 tiers' }).click()
    await expect(tiers).toHaveCount(30)
    await expect(page.getByLabel('Tier 1 League Pass reward').getByText('Needs the League Pass')).toBeVisible()
    // The free track pays every tier but 15 (a few gems on the odd ones); the premium track pays every one.
    await expect(page.getByLabel(/^Tier \d+ free reward$/).getByText('None')).toHaveCount(1)

    await page.evaluate(() => window.__pixelPitchClock!.setPass(true))
    await page.reload()
    await page.getByRole('button', { name: 'Claim premium tier 1' }).click()
    await expect(page.getByLabel('Tier 1 League Pass reward').getByText('Claimed')).toBeVisible()
    await expect(page.getByText(/League Pass active/)).toBeVisible()
  })

  test('the album lists teams of six, with the starter players already collected', async ({ page }) => {
    await foundClub(page)
    await page.goto('/album')
    await expect(page.getByText(/^0 \/ \d+ teams$/)).toBeVisible()
    await expect(page.getByText('Team power 0%')).toBeVisible()
    // The teams with a player in them first; the rest are folded by nation.
    await expect(page.getByRole('region', { name: 'Teams you have started' }).getByRole('listitem').first()).toBeVisible()
    const nation = page.getByRole('region', { name: 'Teams to start' }).getByRole('button', { name: /^Northvale/ })
    await nation.click()
    await expect(nation).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByRole('list', { name: 'Northvale' })).toBeVisible()
    // The starter players are collected. A few of the weakest players are in no team, so up to five slots are filled in.
    await expect(page.locator('[aria-label="Not collected yet"]').first()).toBeVisible()
    const collected = await page.locator('li[aria-label]:not([aria-label="Not collected yet"])').evaluateAll(items => items.filter(item => item.closest('ul')?.className.includes('grid-cols-6')).length)
    expect(collected).toBeLessThanOrEqual(5)
  })
})
