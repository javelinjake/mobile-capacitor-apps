import { advanceClock, expect, foundClub, HOUR, tab, test, todoList } from './helpers'

test.describe('Time away @game', () => {
  test('nine hours away plays the quick opening and then a match every three hours, and shows them in the table and the summary', async ({ page }) => {
    await foundClub(page)
    // Five opening matches in the first 50 minutes, then two more three hours apart. Seven matches cannot reach the
    // 50 points that promote, which would start the table's count again.
    await advanceClock(page, 9 * HOUR + 5 * 60_000)
    await page.goto('/club')
    // The short card says how it went; See all has the matches.
    const away = page.getByRole('region', { name: 'While you were away' })
    await expect(away.getByText(/^7 matches: \d W · \d D · \d L$/)).toBeVisible()
    await away.getByRole('button', { name: /^See all/ }).click()
    const news = page.getByRole('region', { name: 'Club news' })
    await expect(news.getByText(/^7 matches · \d W · \d D · \d L$/)).toBeVisible()
    // The latest matches are listed, each opening its report.
    await expect(news.getByRole('region', { name: 'Matches played' }).getByRole('link')).toHaveCount(3)
    await page.getByRole('dialog', { name: 'While you were away' }).getByRole('button', { name: 'Close' }).click()
    await expect(news).toBeHidden()

    await tab(page, 'Leagues').click()
    await page.getByRole('tab', { name: 'Table' }).click()
    // Every club in the table has played the same seven rounds: the rivals play each other too.
    const table = page.getByRole('region', { name: 'League table' })
    const ours = table.getByRole('row', { name: /Harbour Town/ })
    await expect(ours.getByRole('cell').nth(2)).toHaveText('7')
    const rows = table.locator('tbody tr')
    await expect(rows).toHaveCount(6)
    for (const row of await rows.all())
      await expect(row.getByRole('cell').nth(2)).toHaveText('7')
    // A rival in the table opens their team page.
    await table.getByRole('link').first().click()
    await expect(page).toHaveURL(/\/league\/team\/\d$/)
    await page.goBack()
    // The seven league matches and the debut, each opening its report, on the Fixtures tab, with the way to every match.
    await page.getByRole('tab', { name: 'Fixtures' }).click()
    const results = page.getByRole('region', { name: 'Results' })
    await expect(results.locator('a[href^="/match/"]')).toHaveCount(8)
    await expect(results.getByRole('link', { name: 'All your matches' })).toBeVisible()
    await page.getByRole('tab', { name: 'Table' }).click()
    await table.getByRole('link').first().click()
    await expect(page).toHaveURL(/\/league\/team\/\d$/)
    await expect(page.getByRole('region', { name: 'Their side' }).getByRole('listitem')).toHaveCount(5)
  })

  test('a match played while away can be watched from the club news', async ({ page }) => {
    await foundClub(page)
    // The first match kicks off 5 minutes in; 12 minutes in it was well before the player looked, so it was missed.
    await advanceClock(page, 12 * 60_000)
    await page.goto('/club')
    await page.getByRole('button', { name: /^See all/ }).click()
    await page.getByRole('region', { name: 'Club news' }).getByRole('link', { name: 'Watch the match' }).click()
    await expect(page).toHaveURL(/\/match\/0$/)
    await expect(page.getByText('Park League 3 · Match 1')).toBeVisible()
    await page.getByRole('button', { name: 'Skip to full time' }).click()
    await expect(page.getByLabel('Scorers').or(page.getByText('No goals.'))).toBeVisible()
    await page.getByRole('button', { name: 'Continue' }).click()
    // Seen once, it opens on its result next time instead of playing again.
    await page.goto('/match/0')
    await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Skip to full time' })).toHaveCount(0)
  })

  test('a match the player is there for stops at its live moment, which can be let go', async ({ page }) => {
    await foundClub(page)
    // A minute after the first kick-off: the player was there for it.
    await advanceClock(page, 6 * 60_000)
    await page.goto('/club')
    // It is not news: the player was there. The To do list offers it.
    await expect(page.getByRole('region', { name: 'While you were away' })).toHaveCount(0)
    await (await todoList(page)).getByRole('link', { name: /^Match 1 is in/ }).click()
    await expect(page).toHaveURL(/\/match\/0$/)
    const moment = page.getByRole('region', { name: 'Live moment' })
    // An early moment stops the report on its own; otherwise Skip to full time stops at it.
    const skip = page.getByRole('button', { name: 'Skip to full time' })
    await expect(moment.or(skip)).toBeVisible()
    if (await skip.isVisible())
      await skip.click()
    await expect(moment).toBeVisible()
    await expect(moment.getByRole('button', { name: /^Take it · \d+s$/ })).toBeVisible()
    await moment.getByRole('button', { name: 'Let it play' }).click()
    await expect(moment).toHaveCount(0)
    // Let go, the report carries on from the moment (or ends, if Skip brought it there).
    const scorers = page.getByLabel('Scorers').or(page.getByText('No goals.'))
    await expect(scorers.or(skip)).toBeVisible()
    if (await skip.isVisible())
      await skip.click()
    await expect(scorers).toBeVisible()
  })

  test('in the opening run the player checks the line-up, kicks off each league match, free, and goes on to the next', async ({ page }) => {
    await foundClub(page)
    await page.goto('/club')
    const card = page.getByRole('region', { name: 'Next match' })
    await card.getByRole('button', { name: /^Kick off now/ }).click()
    // The line-up first: the five on the pitch, the odds, then Kick off.
    const sheet = page.getByRole('dialog', { name: 'Your line-up' })
    await expect(sheet.getByRole('region', { name: 'Pitch' })).toBeVisible()
    await expect(sheet.getByText(/^Win \d+% · Draw \d+% · Loss \d+%$/)).toBeVisible()
    await sheet.getByRole('button', { name: 'Kick off' }).click()
    await expect(page).toHaveURL(/\/match\/0$/)
    await expect(page.getByText('Park League 3 · Match 1')).toBeVisible()
    // Its live moment is let go, and the next match is one tap away.
    const moment = page.getByRole('region', { name: 'Live moment' })
    const skip = page.getByRole('button', { name: 'Skip to full time' })
    await expect(moment.or(skip)).toBeVisible()
    if (await skip.isVisible())
      await skip.click()
    // A match the player watches always offers its live moment; Skip stops at it a beat later.
    await expect(moment).toBeVisible()
    await moment.getByRole('button', { name: 'Let it play' }).click()
    await expect(moment).toHaveCount(0)
    // At full time the next match is one tap away, through the same line-up check.
    const skipAgain = page.getByRole('button', { name: 'Skip to full time' })
    if (await skipAgain.isVisible())
      await skipAgain.click()
    await page.getByRole('button', { name: 'Next match' }).click()
    await sheet.getByRole('button', { name: 'Kick off' }).click()
    await expect(page).toHaveURL(/\/match\/1$/)
    // A new match from its kick-off: not the last one's score, not its full time, and the sheet is gone.
    await expect(page.getByText('Park League 3 · Match 2')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Scoreboard' }).getByText('0–0')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Skip to full time' }).or(moment)).toBeVisible()
    await expect(sheet).toHaveCount(0)
    await page.goto('/club')
    await expect(card.getByText('Matchday 3 · League', { exact: false })).toBeVisible()
    // That match's live moment is still to take, and comes before the next kick-off.
    await expect(card.getByRole('link', { name: /^Take your live moment/ })).toBeVisible()
  })

  test('the moments take turns: within three matches one is a run at goal (six, if a save took its turn), played as a short dribble', async ({ page }) => {
    test.setTimeout(90_000)
    await foundClub(page)
    await page.goto('/club')
    await page.getByRole('region', { name: 'Next match' }).getByRole('button', { name: /^Kick off now/ }).click()
    const sheet = page.getByRole('dialog', { name: 'Your line-up' })
    const moment = page.getByRole('region', { name: 'Live moment' })
    const kinds: string[] = []
    // A save can take a match's turn (`chanceFor`), and the attacking kinds carry on around it.
    for (let match = 0; match < 6; match++) {
      await sheet.getByRole('button', { name: 'Kick off' }).click()
      await expect(page).toHaveURL(new RegExp(`/match/${match}$`))
      const skip = page.getByRole('button', { name: 'Skip to full time' })
      await expect(moment.or(skip)).toBeVisible()
      if (await skip.isVisible())
        await skip.click()
      await expect(moment).toBeVisible()
      const kind = (await moment.getByText(/^Your moment: /).textContent())!.replace('Your moment: ', '')
      kinds.push(kind)
      if (kind === 'Run at goal' && (match < 3 || kinds.includes('Save')))
        break
      if (match === 2 && !kinds.includes('Save'))
        break
      await moment.getByRole('button', { name: 'Let it play' }).click()
      await expect(moment).toHaveCount(0)
      // The rest of the match plays on: skip it, or it has reached full time already.
      const next = page.getByRole('button', { name: 'Next match' })
      await expect(skip.or(next)).toBeVisible()
      if (await skip.isVisible())
        await skip.click()
      await next.click()
    }
    // Never the same kind two matches running, and the run comes round within three, or six with a save among them.
    expect(kinds.every((kind, at) => at === 0 || kind !== kinds[at - 1])).toBe(true)
    expect(kinds.at(-1)).toBe('Run at goal')
    await expect(moment.getByText(/^Beat 4 defenders and you score\./)).toBeVisible()
    await moment.getByRole('button', { name: /^Take it/ }).click()
    // Four defenders, not the arcade's long run; standing still is soon over, one way or the other.
    await expect(page.getByText(/^\d of 4 beaten$/)).toBeVisible()
    const result = page.getByLabel('Moment result')
    await expect(result).toBeVisible({ timeout: 20_000 })
    await expect(result.getByText(/^Scored!$|Get past every defender and it was \d–\d\.$/).first()).toBeVisible()
  })

  test('a friendly plays now, pays coins and no league points', async ({ page }) => {
    await foundClub(page)
    await page.goto('/club')
    await page.getByRole('button', { name: 'More for this match' }).click()
    await page.getByRole('dialog', { name: 'Before the match' }).getByRole('button', { name: /^Play a friendly/ }).click()
    await page.getByRole('dialog', { name: 'Your line-up for the friendly' }).getByRole('button', { name: 'Kick off' }).click()
    await expect(page).toHaveURL(/\/match\/-2$/)
    await expect(page.getByText('Friendly · no league points')).toBeVisible()
    await page.getByRole('button', { name: 'Skip to full time' }).click()
    await expect(page.getByText('A friendly: coins, but no league points.')).toBeVisible()
    // Another friendly straight from full time, through the same line-up check, from its own kick-off.
    await page.getByRole('button', { name: 'Play another' }).click()
    await page.getByRole('dialog', { name: 'Your line-up for the friendly' }).getByRole('button', { name: 'Kick off' }).click()
    await expect(page).toHaveURL(/\/match\/-3$/)
    await expect(page.getByRole('region', { name: 'Scoreboard' }).getByText('0–0')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Skip to full time' })).toBeVisible()
  })

  test('a week away climbs out of Park League 3', async ({ page }) => {
    await foundClub(page)
    await advanceClock(page, 7 * 24 * HOUR)
    await page.goto('/club')
    await expect(page.getByRole('region', { name: 'While you were away' }).getByText(/Up to (Park League [12]|Floodlit League [1-3])!/)).toBeVisible()
  })
})
