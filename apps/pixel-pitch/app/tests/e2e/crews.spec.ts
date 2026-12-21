import { expect, foundClub, kickOff, letDebutPlay, signIn, tab, test } from './helpers'

test.describe('Crews @game', () => {
  test('sit beside the league, and need an account', async ({ page }) => {
    await foundClub(page)
    await tab(page, 'Leagues').click()
    await page.getByRole('radio', { name: 'Crew' }).click()
    await expect(page).toHaveURL(/view=crew/)
    await expect(page.getByText('Crews need an account, so your place survives a new phone.')).toBeVisible()
    await page.getByRole('radio', { name: 'League' }).click()
    await page.getByRole('tab', { name: 'Table' }).click()
    await expect(page.getByRole('region', { name: 'League table' })).toBeVisible()
  })

  test('open at Park League 1, and then a crew can be found and joined in one tap', async ({ page }) => {
    await signIn(page, 'crew@example.com')
    await page.getByLabel('Club name').fill('Crew Town')
    await page.getByRole('button', { name: 'Found the club' }).click()
    await kickOff(page)
    await letDebutPlay(page)
    await page.getByRole('button', { name: 'Meet your squad' }).click()
    await page.goto('/league?view=crew')
    await expect(page.getByText(/^Crews open at Park League 1\. You're in Park League 3: 2 promotions away\.$/)).toBeVisible()

    // Promoted to Floodlit League 3 (set straight in the mock's save, as weeks of matches would).
    await page.evaluate(() => {
      const key = Object.keys(sessionStorage).find(entry => entry.startsWith('pp-mock-club:'))!
      const saved = JSON.parse(sessionStorage.getItem(key)!)
      saved.club.state.league.tier = 4
      sessionStorage.setItem(key, JSON.stringify(saved))
    })
    await page.reload()
    const crews = page.getByRole('region', { name: 'Crews' })
    await expect(crews.getByRole('listitem').first()).toBeVisible()
    await page.getByRole('button', { name: 'Find me a crew' }).click()
    const mine = page.getByRole('region', { name: 'Your crew' })
    await expect(mine).toBeVisible()
    await page.getByRole('tab', { name: 'Members' }).click()
    await expect(page.getByRole('region', { name: 'Members' }).getByText('YOU')).toBeVisible()
    await page.getByRole('tab', { name: 'Crew', exact: true }).click()
    await page.getByRole('button', { name: 'Leave the crew' }).click()
    await page.getByRole('button', { name: 'Leave', exact: true }).click()
    await expect(page.getByText(/^You changed crew this week\. You can join or make a crew from Monday /)).toBeVisible()
  })
})

test.describe('The Super Computer @game', () => {
  test('sits on the crew page: this week\'s machine, who is in, and the arcade go', async ({ page }) => {
    await signIn(page, 'super@example.com')
    await page.getByLabel('Club name').fill('Super Town')
    await page.getByRole('button', { name: 'Found the club' }).click()
    await kickOff(page)
    await letDebutPlay(page)
    await page.getByRole('button', { name: 'Meet your squad' }).click()
    // Floodlit League 3, and the coming Monday at midday, so the week's game is still ahead whatever today is.
    await page.evaluate(() => {
      const key = Object.keys(sessionStorage).find(entry => entry.startsWith('pp-mock-club:'))!
      const saved = JSON.parse(sessionStorage.getItem(key)!)
      saved.club.state.league.tier = 4
      sessionStorage.setItem(key, JSON.stringify(saved))
      const now = new Date(Date.now() + window.__pixelPitchClock!.offset())
      const toMonday = (8 - now.getUTCDay()) % 7 || 7
      window.__pixelPitchClock!.advance(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + toMonday, 12) - now.getTime())
    })
    await page.goto('/league?view=crew')
    await page.getByRole('button', { name: 'Find me a crew' }).click()
    await page.getByRole('tab', { name: /^Super Computer/ }).click()
    const card = page.getByRole('region', { name: 'Super Computer' })
    await expect(card.getByRole('heading', { name: 'MAINFRAME Mk I' })).toBeVisible()
    await expect(card.getByText(/^You need \+[\d.]+ on your line-up to play\./)).toBeVisible()
    await expect(card.getByRole('list', { name: 'Who plays' }).getByRole('listitem').first()).toBeVisible()
    await card.getByRole('link', { name: /^Your arcade go: / }).click()
    await expect(page).toHaveURL(/\/crew\/super\/play$/)
    await page.getByRole('button', { name: 'Start your go' }).click()
    await expect(page.getByRole('heading', { name: /^Super Computer go: / })).toBeVisible()
  })
})

test.describe('The Crew Clash @game', () => {
  test('plays a week against a house crew: the reveal at 18:00, the duel at 20:00, the arcade day and the chest', async ({ page }) => {
    await signIn(page, 'clash@example.com')
    await page.getByLabel('Club name').fill('Clash Town')
    await page.getByRole('button', { name: 'Found the club' }).click()
    await kickOff(page)
    await letDebutPlay(page)
    await page.getByRole('button', { name: 'Meet your squad' }).click()
    // Floodlit League 3, and the coming Monday at midday UTC (12:00 or 13:00 in the UK), before that day's reveal.
    await page.evaluate(() => {
      const key = Object.keys(sessionStorage).find(entry => entry.startsWith('pp-mock-club:'))!
      const saved = JSON.parse(sessionStorage.getItem(key)!)
      saved.club.state.league.tier = 4
      sessionStorage.setItem(key, JSON.stringify(saved))
      const now = new Date(Date.now() + window.__pixelPitchClock!.offset())
      const toMonday = (8 - now.getUTCDay()) % 7 || 7
      window.__pixelPitchClock!.advance(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + toMonday, 12) - now.getTime())
    })
    await page.goto('/league?view=crew')
    await page.getByRole('button', { name: 'Find me a crew' }).click()
    await page.getByRole('tab', { name: /^Clash/ }).click()
    const card = page.getByRole('region', { name: 'Crew Clash' })
    await expect(card.getByRole('heading', { name: /^v / })).toBeVisible()
    await expect(card.getByText(/^A computer crew made to match yours/)).toBeVisible()
    const duel = card.getByRole('region', { name: /^Your duel against / }).first()
    await expect(duel.getByText(/^Their line-up is shown at /)).toBeVisible()

    // Six hours on: after the reveal, before kick-off. Their side, and a reply.
    await page.evaluate(() => window.__pixelPitchClock!.advance(6 * 3_600_000 + 5 * 60_000))
    await page.reload()
    await expect(duel.getByText(/^They play \w+\. Kick-off at /)).toBeVisible()
    await expect(duel.getByRole('list', { name: 'Their line-up' }).getByRole('listitem')).toHaveCount(5)
    await expect(duel.getByRole('link', { name: 'Change your line-up' })).toBeVisible()

    // Two hours on: after kick-off. The result.
    await page.evaluate(() => window.__pixelPitchClock!.advance(2 * 3_600_000))
    await page.reload()
    await expect(duel.getByRole('status')).toHaveText(/^(Won|Drew|Lost) \d+–\d+$/)
    await expect(card.getByRole('list', { name: 'Everyone\'s part' }).getByText(/\(you\)$/)).toBeVisible()

    // Wednesday: an arcade day.
    await page.evaluate(() => window.__pixelPitchClock!.advance(40 * 3_600_000))
    await page.reload()
    await card.getByRole('link', { name: /^Arcade day: / }).click()
    await expect(page).toHaveURL(/\/crew\/clash\/play$/)
    await page.getByRole('button', { name: 'Start your go' }).click()
    await expect(page.getByRole('heading', { name: /^Arcade day: / })).toBeVisible()

    // Sunday night: full time, and the chest.
    await page.evaluate(() => window.__pixelPitchClock!.advance(4 * 86_400_000 + 9 * 3_600_000))
    await page.goto('/league?view=crew&tab=clash')
    await expect(card.getByText('Full time', { exact: true })).toBeVisible()
    await card.getByRole('button', { name: 'Open the chest' }).click()
    await expect(page.getByText('Chest opened. Rewards added to your club.')).toBeVisible()
  })
})

test.describe('A crew among strangers @game', () => {
  test('has a wall of set messages instead of chat, and a way to report a problem', async ({ page }) => {
    await signIn(page, 'wall@example.com')
    await page.getByLabel('Club name').fill('Wall Town')
    await page.getByRole('button', { name: 'Found the club' }).click()
    await kickOff(page)
    await letDebutPlay(page)
    await page.getByRole('button', { name: 'Meet your squad' }).click()
    await page.evaluate(() => {
      const key = Object.keys(sessionStorage).find(entry => entry.startsWith('pp-mock-club:'))!
      const saved = JSON.parse(sessionStorage.getItem(key)!)
      saved.club.state.league.tier = 4
      sessionStorage.setItem(key, JSON.stringify(saved))
    })
    await page.goto('/league?view=crew')
    await page.getByRole('button', { name: 'Find me a crew' }).click()

    await page.getByRole('tab', { name: 'Wall' }).click()
    const wall = page.getByRole('region', { name: 'Crew wall' })
    await wall.getByRole('button', { name: 'Say something' }).click()
    await wall.getByRole('group', { name: 'Say to your crew' }).getByRole('button', { name: 'Good luck tonight!' }).click()
    await expect(wall.getByRole('list', { name: 'Messages' }).getByRole('listitem').filter({ hasText: 'You' }).first()).toContainText('Good luck tonight!')
    await wall.getByRole('button', { name: 'Say something' }).click()
    await wall.getByRole('button', { name: 'Thanks, crew!' }).click()
    await expect(page.getByText(/^One message every \d+ minutes\./)).toBeVisible()

    // A member's club name, reported from their sheet.
    await page.getByRole('tab', { name: 'Members' }).click()
    await page.getByRole('region', { name: 'Members' }).getByRole('listitem').nth(1).getByRole('button').click()
    await page.getByRole('button', { name: 'Report their club name' }).click()
    const sheet = page.getByRole('dialog', { name: /^Report / })
    await expect(sheet.getByRole('radio', { name: 'A member\'s club name' })).toBeChecked()
    await sheet.getByRole('button', { name: 'Send the report' }).click()
    await expect(page.getByText('Thanks. Your report went to the Pixel Pitch team.')).toBeVisible()
  })
})
