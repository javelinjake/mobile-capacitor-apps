import { advanceClock, expect, finishFirstSteps, foundClub, HOUR, openSettings, playWarmup, tab, test } from './helpers'

const arcadeTab = (page: Parameters<typeof tab>[0]) => tab(page, 'Arcade')

test.describe('The next tap is always on screen @flow', () => {
  test('the tabs are Club, Packs, Squad, Arcade and Leagues, and Settings is a button in the header', async ({ page }) => {
    await foundClub(page)
    const nav = page.getByRole('navigation', { name: 'Primary' })
    await expect(nav.getByRole('link')).toHaveText([/Club/, /Packs/, /Squad/, /Arcade/, /Leagues/])
    await expect(nav.getByRole('link', { name: /Settings/ })).toHaveCount(0)
    await openSettings(page)
    // Settings is a page you can go back from.
    await page.getByRole('button', { name: 'Back' }).click()
    await expect(page).toHaveURL(/\/squad|\/club/)
  })

  test('the tabs say what is waiting: one at a time while Getting started is open, then where something waits, and never for energy', async ({ page }) => {
    await foundClub(page)
    const nav = page.getByRole('navigation', { name: 'Primary' })
    // A new club: only the tab Getting started leads to next (open a pack) has a dot.
    await expect(nav.getByRole('link', { name: /Packs/ }).getByLabel('something waiting')).toBeVisible()
    await expect(nav.getByRole('link', { name: /Arcade/ }).getByLabel('something waiting')).toHaveCount(0)
    await finishFirstSteps(page)
    await advanceClock(page, 5 * HOUR)
    await page.goto('/club')
    await expect(nav.getByRole('link', { name: /Club/ }).getByLabel('something waiting')).toBeVisible()
    await expect(nav.getByRole('link', { name: /Packs/ }).getByLabel('something waiting')).toBeVisible()
    // Six arcade plays wait too, but they keep: a dot that is always there would say nothing.
    await expect(nav.getByRole('link', { name: /Arcade/ }).getByLabel('something waiting')).toHaveCount(0)
    // The Arcade is a tab now, with its own screen.
    await arcadeTab(page).click()
    await expect(page).toHaveURL(/\/arcade$/)
    await expect(page.getByRole('region', { name: 'Energy' })).toBeVisible()
  })

  test('the club screen opens on Collect, the match and one list of what to do', async ({ page }) => {
    await foundClub(page)
    await finishFirstSteps(page)
    await advanceClock(page, 5 * HOUR)
    await page.goto('/club')
    // The stadium's coins and the arcade tray's tokens are one tap, on the first screen.
    const away = page.getByRole('region', { name: 'While you were away' })
    const collect = away.getByRole('button', { name: /^Collect [1-9][\d,]* coins and \d+ tokens$/ })
    await expect(collect).toBeInViewport()
    const match = page.getByRole('region', { name: 'Next match' })
    const before = (await match.boundingBox())!.y
    await collect.click()
    await expect(collect).toHaveCount(0)
    // Collecting moves nothing: the next tap lands where the player was aiming.
    expect((await match.boundingBox())!.y).toBe(before)
    // One list, four rows until it is opened out.
    const todo = page.getByRole('region', { name: 'To do' })
    await expect(todo.getByRole('listitem')).toHaveCount(4)
    await todo.getByRole('button', { name: /^Show all \d+$/ }).click()
    await expect(todo.getByRole('link', { name: /^Daily challenge/ })).toBeVisible()
    await expect(todo.getByRole('link', { name: /^6 arcade plays/ })).toBeVisible()
    // The rest of the game is on the tiles under it, the Shop among them.
    const tiles = page.getByRole('navigation', { name: 'More to do' })
    await expect(tiles.getByText('6 plays ready')).toBeVisible()
    await tiles.getByRole('link', { name: /^Shop/ }).click()
    await expect(page).toHaveURL(/\/shop/)
    // Back finds the list as it was left, and the screen where it was.
    await page.goBack()
    await expect(todo.getByRole('button', { name: 'Show fewer' })).toBeVisible()
    await expect(tiles.getByRole('link', { name: /^Shop/ })).toBeInViewport()
  })

  test('the wallet opens the shop', async ({ page }) => {
    await foundClub(page)
    await page.goto('/club')
    await page.getByRole('link', { name: /^Wallet:/ }).click()
    await expect(page).toHaveURL(/\/shop/)
  })

  test('the news from while away is a short card, with the rest behind See all, and stays gone once seen', async ({ page }) => {
    await foundClub(page)
    await advanceClock(page, 6 * HOUR)
    await page.goto('/club')
    const away = page.getByRole('region', { name: 'While you were away' })
    await expect(away.getByText(/^\d+ matches: \d+ W · \d+ D · \d+ L$/)).toBeVisible()
    await away.getByRole('button', { name: /^See all/ }).click()
    const sheet = page.getByRole('dialog', { name: 'While you were away' })
    await expect(sheet.getByRole('region', { name: 'Matches played' }).getByText(/^\+[\d,]+ coins, already in your wallet$/)).toBeVisible()
    await sheet.getByRole('button', { name: 'Close' }).click()
    // Seen, but still there to collect from until the player leaves.
    await away.getByRole('button', { name: /^Collect [\d,]+ coins and \d+ tokens$/ }).click()
    await expect(away).toBeVisible()
    await page.reload()
    await expect(page.getByRole('region', { name: 'Collect' })).toBeVisible()
    await expect(away).toHaveCount(0)
  })

  test('club news waits for the player, even when they come back on another screen and do something there first', async ({ page }) => {
    await foundClub(page)
    await page.goto('/packs')
    await advanceClock(page, 6 * HOUR)
    await page.reload()
    await page.getByRole('button', { name: 'Open a pack' }).click()
    // The players wait to be signed or sold; the player leaves them for later and goes to the club.
    await page.getByRole('button', { name: 'Later' }).click()
    await tab(page, 'Club').click()
    await expect(page.getByRole('region', { name: 'While you were away' }).getByText(/^\d+ matches: /)).toBeVisible()
  })

  test('the quest chain shows one step at a time, leads to it, and is claimed on the club screen for its reward', async ({ page }) => {
    await foundClub(page)
    await page.goto('/club')
    const quests = page.getByRole('region', { name: 'Quests' })
    await expect(quests.getByRole('heading', { name: 'Getting started' })).toBeVisible()
    await expect(quests.getByText('Open a pack from your shelf')).toBeVisible()
    await quests.getByRole('link', { name: 'Go' }).click()
    await expect(page).toHaveURL(/\/packs/)
    await page.getByRole('button', { name: 'Open a pack' }).click()
    await page.getByRole('button', { name: 'Later' }).click()
    // Done: only the Club tab has a dot now, where the step is claimed.
    const nav = page.getByRole('navigation', { name: 'Primary' })
    await expect(nav.getByRole('link', { name: /Packs/ }).getByLabel('something waiting')).toHaveCount(0)
    await tab(page, 'Club').click()
    await quests.getByRole('button', { name: 'Claim' }).click()
    await expect(page.getByText('Claimed: 300 coins')).toBeVisible()
    // The next step.
    await expect(quests.getByText('Sign a player to your squad')).toBeVisible()
    await expect(quests.getByText('2/28')).toBeVisible()
  })

  test('a later quest step\'s Go keeps the finger going: train a player, from the list to the Train button', async ({ page }) => {
    await foundClub(page)
    await page.evaluate(() => {
      const store = [sessionStorage, localStorage].find(entry => Object.keys(entry).some(key => key.startsWith('pp-mock-club:')))!
      const key = Object.keys(store).find(entry => entry.startsWith('pp-mock-club:'))!
      const saved = JSON.parse(store.getItem(key)!)
      saved.club.state.quests.claimed = ['open-pack', 'sign', 'first-match', 'arcade', 'calendar', 'first-stand', 'matches-3', 'packs-5', 'chance', 'collect']
      saved.club.state.coins = 50_000
      store.setItem(key, JSON.stringify(saved))
    })
    await page.goto('/club')
    const quests = page.getByRole('region', { name: 'Quests' })
    await expect(quests.getByText('Train a player')).toBeVisible()
    await quests.getByRole('link', { name: 'Go' }).click()
    await expect(page).toHaveURL(/\/squad\?view=train/)
    const row = page.locator('[data-hint="train-player"]')
    await expect(row).toHaveClass(/pp-guide/)
    await row.click()
    await expect(page.locator('[data-hint="train-confirm"]')).toHaveClass(/pp-guide/)
    await page.locator('[data-hint="train-confirm"]').click()
    // Done: the finger moves on to claiming it, in the To do list.
    await expect(page.locator('[data-hint="train-confirm"].pp-guide')).toHaveCount(0)
  })

  test('after the first match, a strip above the tabs and a pulsing tab say where the next step is', async ({ page }) => {
    await foundClub(page)
    await page.goto('/squad')
    const next = page.getByRole('complementary', { name: 'Next step' })
    await expect(next).toContainText('Open a pack from your shelf')
    const nav = page.getByRole('navigation', { name: 'Primary' })
    await expect(nav.getByRole('link', { name: /Packs.*your next step/ })).toBeVisible()
    await next.getByRole('link', { name: 'Go' }).click()
    await expect(page).toHaveURL(/\/packs/)
    // On the step's own screen, nothing more to point at.
    await expect(next).toHaveCount(0)
    await page.getByRole('button', { name: 'Open a pack' }).click()
    await page.getByRole('button', { name: 'Later' }).click()
    // Left half-open, the pack comes first: the finger is on Open it, here on this screen.
    await expect(page.getByRole('button', { name: 'Open it' })).toHaveClass(/pp-guide/)
    await expect(next).toHaveCount(0)
    await page.getByRole('button', { name: 'Open it' }).click()
    // Inside the pack, the finger follows the reveal to its last button.
    await expect(page.getByRole('button', { name: 'Tear open the pack' })).toHaveClass(/pp-guide/)
    await page.getByRole('button', { name: 'Tear open the pack' }).click()
    await page.getByRole('button', { name: 'Reveal all' }).click()
    await expect(page.getByRole('button', { name: 'Done', exact: true })).toHaveClass(/pp-guide/)
    await page.getByRole('button', { name: 'Done', exact: true }).click()
    // Done: now the strip points to the club screen, where it is claimed.
    await expect(next).toContainText('Claim your reward on the Club screen')
    await expect(nav.getByRole('link', { name: /Club.*your next step/ })).toBeVisible()
    await expect(page.getByTestId('hint-finger')).toHaveCSS('display', 'block')
    await nav.getByRole('link', { name: /Club/ }).click()
    await expect(page.getByRole('button', { name: 'Claim', exact: true })).toHaveClass(/pp-guide/)
  })

  test('the line-up check and the kick-off are the next taps once the first packs are claimed', async ({ page }) => {
    await foundClub(page)
    await finishFirstSteps(page, 2)
    await page.goto('/club')
    await expect(page.getByRole('button', { name: /Kick off now/ })).toHaveClass(/pp-guide/)
    await page.getByRole('button', { name: /Kick off now/ }).click()
    const sheet = page.getByRole('dialog', { name: 'Your line-up' })
    await expect(sheet.getByRole('button', { name: 'Kick off', exact: true })).toHaveClass(/pp-guide/)
  })

  test('a pack is signed or sold in one tap: the suggestion, or everyone sold', async ({ page }) => {
    await foundClub(page)
    await page.goto('/packs')
    await page.getByRole('button', { name: 'Open a pack' }).click()
    await page.getByRole('button', { name: 'Tear open the pack' }).click()
    await page.getByRole('button', { name: 'Reveal all' }).click()
    const whole = page.getByRole('radiogroup', { name: 'The whole pack' })
    await expect(whole.getByRole('radio', { name: 'Suggested' })).toHaveAttribute('aria-checked', 'true')
    await expect(page.getByText(/^Suggested: /)).toBeVisible()
    await whole.getByRole('radio', { name: 'Sell all' }).click()
    await expect(page.getByText(/\+[1-9]\d* coins from sales/)).toBeVisible()
    await whole.getByRole('radio', { name: 'Suggested' }).click()
    await expect(whole.getByRole('radio', { name: 'Suggested' })).toHaveAttribute('aria-checked', 'true')
  })

  test('after an arcade play, the result says what it earned, with no Claim button, and the way back', async ({ page }) => {
    await foundClub(page)
    await advanceClock(page, 5 * HOUR)
    await page.goto('/arcade/keepy')
    await page.getByRole('button', { name: /^Start/ }).click()
    // Keepy-Uppy moves at once, so it counts in first.
    await expect(page.getByRole('timer', { name: 'Get ready' })).toBeVisible()
    await expect(page.getByLabel('Result')).toBeVisible({ timeout: 20_000 })
    await expect(page.getByLabel('Tokens earned')).toHaveText(/^\+\d+ tokens$/)
    await expect(page.getByRole('button', { name: /^Claim/ })).toHaveCount(0)
    await page.getByRole('link', { name: 'Back to the arcade' }).click()
    await expect(page).toHaveURL(/\/arcade$/)
  })

  test('opening a pack can be rushed: Reveal all goes straight to sign or sell, and the next pack is one tap away', async ({ page }) => {
    await foundClub(page)
    // A full shelf: three packs, one every four hours.
    await advanceClock(page, 12 * HOUR + 60_000)
    await page.goto('/packs')
    await page.getByRole('button', { name: 'Open a pack' }).click()
    await page.getByRole('button', { name: 'Tear open the pack' }).click()
    await page.getByRole('button', { name: 'Reveal all' }).click()
    await expect(page.getByRole('heading', { name: 'Your new players' })).toBeVisible()
    // Done names the pack it opens next: another Club pack, the same kind as this one.
    await page.getByRole('button', { name: /^Done · next Club pack \(\d+ left\)$/ }).click()
    // The next pack is open at once, ready to tear.
    await expect(page.getByRole('button', { name: 'Tear open the pack' })).toBeVisible()
  })

  test('the match card has everything before kick-off: the lineup, the warm-up and a friendly', async ({ page }) => {
    test.setTimeout(90_000)
    await foundClub(page)
    await page.goto('/club')
    const match = page.getByRole('region', { name: 'Next match' })
    await expect(match.getByText(/^Win \d+%$/)).toBeVisible()
    await match.getByRole('button', { name: 'Warm up' }).click()
    const warmup = await playWarmup(page)
    await warmup.getByRole('button', { name: 'Done' }).click()
    await match.getByRole('link', { name: 'Line-up' }).click()
    await expect(page).toHaveURL(/\/squad/)
  })
})

test.describe('A short pop-up on each new screen @flow', () => {
  test.use({ screenIntros: true })

  test('shows once per screen, says more on request, and every hint can be skipped and brought back', async ({ page }) => {
    await foundClub(page)
    // The squad's first visit after the debut has its own sheet, so its pop-up waits for another visit.
    await page.getByRole('button', { name: 'Got it' }).click()
    await tab(page, 'Packs').click()
    const intro = page.getByRole('dialog', { name: 'Packs' })
    await expect(intro).toContainText('Open packs to sign players')
    await intro.getByRole('button', { name: 'See more' }).click()
    await expect(intro.getByRole('heading', { name: 'Your shelf' })).toBeVisible()
    await intro.getByRole('button', { name: 'Got it' }).click()
    await expect(intro).toHaveCount(0)
    // Once only.
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Packs' })).toBeVisible()
    await expect(page.getByRole('dialog', { name: 'Packs' })).toHaveCount(0)
    // The same help is behind the "i" in the header.
    await page.getByRole('button', { name: 'Help: Packs' }).click()
    await expect(page.getByRole('dialog', { name: 'Packs' }).getByRole('heading', { name: 'Your shelf' })).toBeVisible()
    await page.getByRole('dialog', { name: 'Packs' }).getByRole('button', { name: 'Close' }).click()

    // Skipping turns off the finger, the Next strip and the pop-ups.
    await tab(page, 'Arcade').click()
    await page.getByRole('dialog', { name: 'Arcade' }).getByRole('button', { name: 'Skip all hints' }).click()
    await expect(page.getByRole('dialog', { name: 'Arcade' })).toHaveCount(0)
    await expect(page.getByTestId('hint-finger')).toHaveCount(0)
    await expect(page.getByRole('complementary', { name: 'Next step' })).toHaveCount(0)

    // Settings brings them back, from the start.
    await openSettings(page)
    await expect(page.getByRole('switch', { name: /Show hints/ })).toHaveAttribute('aria-checked', 'false')
    await page.getByRole('button', { name: /Show hints again/ }).click()
    await expect(page.getByRole('switch', { name: /Show hints/ })).toHaveAttribute('aria-checked', 'true')
    await page.goto('/packs')
    await expect(page.getByRole('dialog', { name: 'Packs' })).toBeVisible()
  })
})
