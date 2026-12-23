import { advanceClock, expect, foundClub, HOUR, playWarmup, test } from './helpers'

test.describe('Stadium, warm-up and arcade @game', () => {
  test('the stadium piles up coins while away and pays them when collected', async ({ page }) => {
    await foundClub(page)
    await advanceClock(page, 3 * HOUR + 60_000)
    await page.goto('/club')
    // One button takes the stadium's coins and the arcade tray's tokens, on the first screen without a scroll.
    const away = page.getByRole('region', { name: 'While you were away' })
    const collect = away.getByRole('button', { name: /^Collect 18\d coins and 7\d tokens$/ })
    await expect(collect).toBeInViewport()
    await collect.click()
    // The card stays where it is, so nothing under it moves.
    await expect(away.getByRole('button', { name: /^(Nothing to collect yet|▶ Double it)/ })).toBeVisible()
    // Next time there is no news: a slim row, with how full the stadium is.
    await page.reload()
    const row = page.getByRole('region', { name: 'Collect' })
    await expect(row.getByRole('progressbar', { name: 'Stadium: how full' })).toBeVisible()
    await expect(row.getByText(/^Full in \dh \d{2}m$/)).toBeVisible()
    await page.goto('/arcade')
    await expect(page.getByRole('region', { name: 'Token tray' }).getByText(/^You have 7\d\./)).toBeVisible()
  })

  test('the stadium page builds a stand once the club can pay, and the ground grows', async ({ page }) => {
    await foundClub(page)
    await advanceClock(page, 4 * 24 * HOUR)
    await page.goto('/club')
    await page.getByRole('navigation', { name: 'More to do' }).getByRole('link', { name: /^Stadium/ }).click()
    await expect(page).toHaveURL(/\/stadium$/)
    const stands = page.getByRole('region', { name: 'Stands' })
    const north = stands.getByRole('button', { name: /^Build the North Stand to level 1 for 500 coins$/ })
    await expect(north).toBeEnabled()
    await north.click()
    // The stand goes up as a building site (a crane, a digger), then the new seats fade in.
    await expect(page.getByRole('status').filter({ hasText: 'Building the North Stand' })).toBeAttached()
    await expect(page.getByText('North Stand level 1: +30 coins an hour')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Your ground' }).getByText('90 coins an hour')).toBeVisible()
    await expect(page.getByRole('img', { name: /North Stand 1/ })).toBeVisible()
  })

  test('a build always shows its price, says why it cannot be built yet, and a locked building says when it opens', async ({ page }) => {
    await foundClub(page)
    await page.goto('/stadium')
    const stands = page.getByRole('region', { name: 'Stands' })
    // The price, never the shortfall in its place; what is missing goes under it.
    const west = stands.getByRole('button', { name: 'Build the West Stand to level 1 for 3,500 coins' })
    await expect(west).toContainText('3,500')
    await expect(west).toBeDisabled()
    await expect(west).toHaveAccessibleDescription(/^You need [\d,]+ more coins\.$/)

    await page.getByRole('tab', { name: 'Club grounds' }).click()
    await expect(page).toHaveURL(/\/stadium\?tab=grounds$/)
    const locked = page.getByRole('button', { name: /^Training Ground, locked\. Opens in / })
    await locked.click()
    const sheet = page.getByRole('dialog', { name: 'Training Ground' })
    await expect(sheet.getByText(/^Level 1: /)).toBeVisible()
    await expect(sheet.getByText(/points? to win before you go up\.$/)).toBeVisible()
    await sheet.getByRole('button', { name: 'Got it' }).click()
    await expect(sheet).toBeHidden()
  })

  test('the Physio Room is built at once, then a timed level holds the one build slot until it is done', async ({ page }) => {
    await foundClub(page)
    await page.evaluate(() => window.__pixelPitchPlaytest!.grant({ coins: 100_000 }))
    await page.goto('/stadium?tab=grounds')
    const physio = page.getByRole('region', { name: 'Club grounds' }).getByRole('group', { name: 'Physio Room' })
    await physio.getByRole('button', { name: /^Build the Physio Room to level 1 for 1,500 coins$/ }).click()
    await expect(page.getByText('Physio Room level 1 built')).toBeVisible()
    await expect(physio.getByText('Level 1 of 5')).toBeVisible()

    // Level 2 takes half an hour: the slot is busy, for the stands too.
    await physio.getByRole('button', { name: /^Build the Physio Room to level 2 for 8,000 coins$/ }).click()
    await expect(page.getByText('Physio Room level 2: ready in 30 min')).toBeVisible()
    await expect(page.getByRole('status', { name: 'Build under way' })).toHaveText(/Building: Physio Room level 2/)
    await page.getByRole('tab', { name: 'Stadium' }).click()
    const north = page.getByRole('region', { name: 'Stands' }).getByRole('button', { name: /^Build the North Stand/ })
    await expect(north).toBeDisabled()
    await expect(north).toHaveAccessibleDescription('One build at a time: the Physio Room level 2 is going up.')
    await page.getByRole('tab', { name: 'Club grounds' }).click()

    // The arcade bar has the first level's extra point.
    await page.goto('/arcade')
    await expect(page.getByRole('region', { name: 'Energy' }).getByText('7 / 7')).toBeVisible()

    // Half an hour later the server has finished it, and the club news says so.
    await advanceClock(page, 31 * 60_000)
    await page.goto('/club')
    await page.getByRole('button', { name: /^See all/ }).click()
    await expect(page.getByRole('region', { name: 'Club news' }).getByRole('group', { name: 'Built' })).toContainText('Physio Room level 2')
    await page.goto('/stadium?tab=grounds')
    await expect(page.getByRole('status', { name: 'Build under way' })).toHaveCount(0)
    await expect(physio.getByText('Level 2 of 5')).toBeVisible()
  })

  test('the Training Ground trains a player while away, and the office assistant warms up every league match', async ({ page }) => {
    await foundClub(page)
    await page.evaluate(() => {
      window.__pixelPitchPlaytest!.climb(2)
      window.__pixelPitchPlaytest!.grant({ coins: 100_000 })
    })
    await page.goto('/stadium?tab=grounds')
    const grounds = page.getByRole('region', { name: 'Club grounds' })
    const ground = grounds.getByRole('group', { name: 'Training Ground' })
    await ground.getByRole('button', { name: /^Build the Training Ground to level 1 for 4,000 coins$/ }).click()
    await expect(page.getByText('Training Ground level 1 built')).toBeVisible()
    await expect(ground.getByText('Now: 1 player at a time · 60 min a session · 25% off')).toBeVisible()

    await ground.getByRole('button', { name: 'A slot free · choose a player' }).click()
    const pick = ground.getByRole('list', { name: 'Players who can train' }).getByRole('button').first()
    const label = await pick.getAttribute('aria-label')
    const name = label!.replace(/^Train (.+) for [\d,]+ coins$/, '$1')
    await pick.click()
    await expect(page.getByText(`${name} is training: back in 60 min`)).toBeVisible()
    await expect(ground.getByText('Every slot is in use.')).toBeVisible()

    await advanceClock(page, 61 * 60_000)
    await page.reload()
    await ground.getByRole('button', { name: `Collect ${name}` }).click()
    await expect(page.getByText(`${name}: +1 trained`)).toBeVisible()
    await expect(ground.getByRole('button', { name: 'A slot free · choose a player' })).toBeVisible()

    const office = grounds.getByRole('group', { name: 'Manager\'s Office' })
    await office.getByRole('button', { name: /^Build the Manager's Office to level 1 for 8,000 coins$/ }).click()
    await expect(page.getByText('Manager\'s Office level 1 built')).toBeVisible()
    await page.goto('/club')
    await expect(page.getByRole('region', { name: 'Next match' }).getByText('Your assistant warms the side up: +2% attack.')).toBeVisible()
  })

  test('the Youth Academy signs one of its intake free, then the next intake is on its way', async ({ page }) => {
    await foundClub(page)
    await page.evaluate(() => {
      window.__pixelPitchPlaytest!.climb(3)
      window.__pixelPitchPlaytest!.grant({ coins: 100_000 })
    })
    await page.goto('/stadium?tab=grounds')
    const academy = page.getByRole('region', { name: 'Club grounds' }).getByRole('group', { name: 'Youth Academy' })
    await academy.getByRole('button', { name: /^Build the Youth Academy to level 1 for 6,000 coins$/ }).click()
    await expect(page.getByText('Youth Academy level 1 built')).toBeVisible()
    await academy.getByRole('link', { name: 'Intake ready · sign a player' }).click()
    await expect(page).toHaveURL(/\/academy$/)
    const first = page.getByRole('listitem').first()
    const name = await first.locator('span.text-xl').textContent()
    await first.getByRole('button', { name: 'Sign' }).click()
    await expect(page.getByText(`${name} has signed from the academy.`)).toBeVisible()
    await expect(page).toHaveURL(/\/stadium\?tab=grounds$/)
    await expect(academy.getByRole('status', { name: 'Next intake' })).toBeVisible()
  })

  test('the warm-up is a free play of one arcade game, once a match, and the result is kept', async ({ page }) => {
    test.setTimeout(90_000)
    await foundClub(page)
    await page.goto('/arcade')
    const tray = page.getByRole('region', { name: 'Token tray' })
    const tokensBefore = await tray.getByText(/^You have \d+\./).textContent()
    await page.goto('/club')
    const match = page.getByRole('region', { name: 'Next match' })
    await match.getByRole('button', { name: 'Warm up' }).click()
    const warmup = page.getByRole('dialog', { name: 'Warm-up' })
    await expect(warmup.getByRole('heading', { name: /^Today's warm-up: (Free Kick|Keepy-Uppy|Penalty Shootout|Keeper Reflex|Dribble Dash)$/ })).toBeVisible()
    await expect(warmup.getByText('Score 80%+ for +10% attack, 45%+ for +5%, anything else +2%.')).toBeVisible()
    await playWarmup(page)
    await expect(warmup.getByText(/^(Free Kick|Keepy-Uppy|Penalty Shootout|Keeper Reflex|Dribble Dash): \d+ of \d+ \(\d+%\)$/)).toBeVisible()
    await expect(warmup.getByRole('status')).toHaveText(/^(Gold!|Good warm-up|Not your best)$/)
    await expect(warmup.getByText(/^\+(10|5|2)% attack in your next league match only\.$/)).toBeVisible()
    await warmup.getByRole('button', { name: 'Done' }).click()
    // One try a match: the card now shows what it gave instead of offering another.
    await expect(match.getByRole('button', { name: 'Warm up' })).toHaveCount(0)
    await expect(match.getByRole('button', { name: /^Warmed up: \+(10|5|2)% attack$/ })).toBeVisible()
    // It cost no energy and paid no tokens.
    await page.goto('/arcade')
    await expect(page.getByRole('region', { name: 'Energy' }).getByText('6 / 6')).toBeVisible()
    await expect(tray.getByText(/^You have \d+\./)).toHaveText(tokensBefore!)
  })

  test('Free Kick: five kicks over the wall, scored by the server, paying tokens, and costing one energy', async ({ page }) => {
    test.setTimeout(60_000)
    await foundClub(page)
    await page.goto('/arcade')
    await expect(page.getByRole('region', { name: 'Token tray' }).getByText(/Tray: 0 tokens/)).toBeVisible()
    await expect(page.getByRole('region', { name: 'Energy' }).getByText('6 / 6')).toBeVisible()
    await page.getByRole('region', { name: 'Free Kick' }).getByRole('link', { name: /Play · 1 energy/ }).click()
    await page.getByRole('button', { name: /^Start/ }).click()
    // Every game counts in first, with how to play on the 3-2-1; the aim only starts at GO.
    await expect(page.getByRole('timer', { name: 'Get ready' })).toBeVisible()
    await expect(page.getByRole('timer', { name: 'Get ready' })).toBeHidden({ timeout: 5000 })
    for (let kick = 1; kick <= 5; kick++) {
      await expect(page.getByText(`Kick ${kick} of 5`)).toBeVisible()
      // Every kick says how far out it is and which corner; the last is always fast, and the screen says so.
      await expect(page.getByText(/^\d+ yards out · top (left|right) corner$/)).toBeVisible()
      if (kick === 5)
        await expect(page.getByText(/Fast aim!/)).toBeVisible()
      await page.waitForTimeout(300)
      await page.getByRole('button', { name: 'KICK!' }).click()
      await expect(page.getByText(/^(Into the wall!|Wide!|Saved!|Goal!|Top corner!)( ×2)?$/)).toBeVisible()
    }
    const result = page.getByLabel('Result')
    await expect(result).toBeVisible({ timeout: 10_000 })
    await expect(result.getByText('GAME OVER')).toBeVisible()
    // The sum is spelled out: the score, the most it could be, and the tokens it paid.
    await expect(result.getByText(/^Score \d+ of 27$/)).toBeVisible()
    await expect(result.getByLabel('Tokens earned')).toHaveText(/^\+\d+ tokens$/)
    // The play is scored against the best so far, and offers another go, with the energy left.
    await expect(result.getByRole('status')).toHaveText(/best|board|Level|off your/i)
    await expect(page.getByRole('button', { name: /Play again · 5 energy left/ })).toBeVisible()
    await page.getByRole('link', { name: 'Back to the arcade' }).click()
    await expect(page.getByRole('region', { name: 'Energy' }).getByText('5 / 6')).toBeVisible()
  })

  test('Penalty Shootout: five shots against a keeper, scored by the server, sharing the same energy', async ({ page }) => {
    test.setTimeout(60_000)
    await foundClub(page)
    await page.goto('/arcade')
    await expect(page.getByRole('region', { name: 'Penalty Shootout' }).getByText(/Not played yet/)).toBeVisible()
    await page.getByRole('region', { name: 'Penalty Shootout' }).getByRole('link', { name: /Play · 1 energy/ }).click()
    await page.getByRole('button', { name: /^Start/ }).click()
    // Every game counts in first, with how to play on the 3-2-1; the aim only starts at GO.
    await expect(page.getByRole('timer', { name: 'Get ready' })).toBeVisible()
    await expect(page.getByRole('timer', { name: 'Get ready' })).toBeHidden({ timeout: 5000 })
    for (let penalty = 1; penalty <= 5; penalty++) {
      await expect(page.getByText(`Penalty ${penalty} of 5`)).toBeVisible()
      await page.waitForTimeout(300)
      await page.getByRole('button', { name: 'SHOOT!' }).click()
      await expect(page.getByText(/^(Wide!|Over the bar!|Saved!|Goal!|Corner! 2 points)$/)).toBeVisible()
    }
    const result = page.getByLabel('Result')
    await expect(result).toBeVisible({ timeout: 10_000 })
    await expect(result.getByText(/^Score \d+ of 10$/)).toBeVisible()
    await expect(result.getByLabel('Tokens earned')).toHaveText(/^\+\d+ tokens$/)
    await page.getByRole('link', { name: 'Back to the arcade' }).click()
    await expect(page.getByRole('region', { name: 'Energy' }).getByText('5 / 6')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Penalty Shootout' }).getByText(/(Best: \d+ \/ 10|Not played yet)/)).toBeVisible()
  })

  test('Keepy-Uppy: the ball drops with no taps, and the server scores the play', async ({ page }) => {
    test.setTimeout(60_000)
    await foundClub(page)
    await page.goto('/arcade/keepy')
    await page.getByRole('button', { name: /^Start/ }).click()
    // It counts in 3, 2, 1 over the game itself, at the game's own size, so nothing moves when it starts.
    const timer = page.getByRole('timer', { name: 'Get ready' })
    await expect(timer).toBeVisible()
    await expect(page.getByLabel('Keepy-Uppy game')).toBeVisible()
    const during = await page.getByLabel('Keepy-Uppy game').boundingBox()
    await expect(timer).toBeHidden()
    expect(await page.getByLabel('Keepy-Uppy game').boundingBox()).toEqual(during)
    // No text under the game while it runs: it moved the page when it changed.
    await expect(page.getByText(/Gold ball next/)).toHaveCount(0)
    await expect(page.getByText('30s')).toBeVisible()
    const result = page.getByLabel('Result')
    await expect(result).toBeVisible({ timeout: 20_000 })
    await expect(result.getByText('Score 0 of 33')).toBeVisible()
    await expect(result.getByLabel('Tokens earned')).toHaveText('+0 tokens')
    await expect(result.getByText(/Nothing this time/)).toBeVisible()
  })

  test('the arcade tray fills while away and is collected into tokens', async ({ page }) => {
    await foundClub(page)
    await advanceClock(page, 5 * HOUR)
    await page.goto('/arcade')
    const tray = page.getByRole('region', { name: 'Token tray' })
    await expect(tray.getByText(/Tray: 1[12]\d tokens/)).toBeVisible()
    await tray.getByRole('button', { name: 'Collect' }).click()
    await expect(tray.getByText(/Tray: 0 tokens/)).toBeVisible()
    await expect(tray.getByText(/You have 1[12]\d\./)).toBeVisible()
  })

  test('energy runs out after six plays, comes back one at a time, and an extra play costs gems', async ({ page }) => {
    test.setTimeout(90_000)
    await foundClub(page)
    for (let play = 0; play < 6; play++) {
      await page.goto('/arcade/keepy')
      await page.getByRole('button', { name: /^Start/ }).click()
      await expect(page.getByLabel('Result')).toBeVisible({ timeout: 20_000 })
    }
    await page.goto('/arcade')
    await expect(page.getByRole('region', { name: 'Energy' }).getByText('0 / 6')).toBeVisible()
    const keepy = page.getByRole('region', { name: 'Keepy-Uppy' })
    await expect(page.getByText(/^Out of energy/)).toBeVisible()
    await expect(keepy.getByRole('link', { name: /Extra play · 20 gems/ })).toBeVisible()
    // The other game shares the same bar.
    await expect(page.getByRole('region', { name: 'Free Kick' }).getByRole('link', { name: /Play · 1 energy/ })).toHaveCount(0)

    // One point comes back after 90 minutes.
    await advanceClock(page, 90 * 60_000)
    await page.goto('/arcade')
    await expect(page.getByRole('region', { name: 'Energy' }).getByText('1 / 6')).toBeVisible()
    await expect(keepy.getByRole('link', { name: /Play · 1 energy/ })).toBeVisible()
  })

  test('one game a day pays extra tokens, and each game shows your best', async ({ page }) => {
    await foundClub(page)
    await page.goto('/arcade')
    await expect(page.getByText(/Today \+50% tokens/)).toHaveCount(1)
    await expect(page.getByRole('region', { name: 'Keepy-Uppy' }).getByText('Not played yet')).toBeVisible()
    await page.goto('/arcade/keepy')
    await page.getByRole('button', { name: /^Start/ }).click()
    await expect(page.getByLabel('Result')).toBeVisible({ timeout: 20_000 })
    // No kicks scored, so nothing is on the board; a later play with taps would set a best.
    await expect(page.getByRole('status').filter({ hasText: /Nothing on the board/ })).toBeVisible()
  })
})
