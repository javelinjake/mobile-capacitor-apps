import type { Page } from '@playwright/test'
import { expect, foundClub, test } from './helpers'

const tools = (page: Page, tool: 'cupNow' | 'cupDraw' | 'endCupDay' | 'fillBench') => page.evaluate(name => window.__pixelPitchPlaytest![name](), tool)

test.describe('Level cups @game', () => {
  test('a new club plays the Park Shield from its first day, a tie a day', async ({ page }) => {
    await foundClub(page)
    await page.goto('/league?tab=cups')
    const shield = page.getByRole('region', { name: 'Park Shield' })
    await expect(shield.getByText('Round 1 of 3')).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: /Leagues/ })).toBeVisible()
    await shield.getByRole('button', { name: 'Play the tie' }).click()
    // The tie is told as a match, as a league one is, and full time says what it means.
    await expect(page).toHaveURL(/\/cup\/tie$/)
    await expect(page.getByText('Park Shield · round 1')).toBeVisible()
    await page.getByRole('button', { name: 'Skip to full time' }).click()
    const result = page.getByRole('region', { name: 'Tie result' })
    await expect(result.getByText(/^(Through to round 2|Knocked out|Level at full time: penalties)$/)).toBeVisible()
    await expect(page.getByRole('button', { name: /^(Back to the cups|Take the shoot-out)$/ })).toBeVisible()
  })

  test('a cup tie ready shows on the club screen, and the next one counts down once it is played', async ({ page }) => {
    await foundClub(page)
    await page.goto('/club')
    // Ready, it is in Ready now, not in Coming up: never in both.
    const coming = page.getByRole('region', { name: 'Coming up' })
    await expect(coming.getByText(/cup tie/i)).toHaveCount(0)
    await page.getByRole('region', { name: 'Ready now' }).getByRole('link', { name: 'Cup tie to play' }).click()
    await expect(page).toHaveURL(/\/league\?tab=cups$/)
    const shield = page.getByRole('region', { name: 'Park Shield' })
    await shield.getByRole('button', { name: 'Play the tie' }).click()
    await page.getByRole('button', { name: 'Skip to full time' }).click()
    await page.goto('/league?tab=cups')
    // A level game waits on its shoot-out; settled on ratings, the day's tie is done either way.
    await expect(page.getByRole('region', { name: 'Park Shield' }).getByRole('list', { name: 'Results' }).or(page.getByRole('region', { name: 'Today\'s tie' }))).toBeVisible()
    const settle = page.getByRole('button', { name: 'Settle it on ratings' })
    if (await settle.isVisible()) {
      await settle.click()
      await expect(settle).toBeHidden()
    }
    const shieldNow = page.getByRole('region', { name: 'Park Shield' })
    const status = shieldNow.getByRole('status', { name: 'Next tie' })
    const out = shieldNow.getByText(/^Out in round/)
    // Through, it counts down to the next tie; knocked out, there is none.
    await expect(status.or(out)).toBeVisible()
    if (await out.isVisible())
      return
    await expect(status.getByText(/^Next tie in (\d+h \d{2}m|\d+:\d{2})$/)).toBeVisible()
    await page.goto('/club')
    await expect(coming.getByText('Next cup tie')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Ready now' }).getByText(/cup tie/i)).toHaveCount(0)
  })

  test('a tie left for the day is played for the club at midnight', async ({ page }) => {
    await foundClub(page)
    await tools(page, 'cupNow')
    await tools(page, 'endCupDay')
    await page.goto('/league?tab=cups')
    const results = page.getByRole('list', { name: 'Results' })
    await expect(results.getByText(/^R1 v /)).toBeVisible()
    await expect(results.getByText('auto')).toBeVisible()
  })

  test('a level tie goes to a shoot-out: five penalties, then five saves', async ({ page }) => {
    test.setTimeout(120_000)
    await foundClub(page)
    await tools(page, 'cupNow')
    await tools(page, 'cupDraw')
    await page.goto('/league?tab=cups')
    const today = page.getByRole('region', { name: 'Today\'s tie' })
    await expect(today.getByText('Level at 1–1: penalties. Take five, then save five.')).toBeVisible()
    await today.getByRole('link', { name: 'Take the shoot-out' }).click()
    await expect(page).toHaveURL(/\/cup\/shootout$/)
    await page.getByRole('button', { name: 'Start the shoot-out' }).click()
    await expect(page.getByRole('heading', { name: 'Take five penalties' })).toBeVisible()

    const shoot = page.getByRole('button', { name: 'SHOOT!' })
    const saves = page.getByRole('heading', { name: 'Now save five' })
    for (let tries = 0; tries < 60 && !(await saves.isVisible()); tries++) {
      if (await shoot.isEnabled({ timeout: 300 }).catch(() => false))
        await shoot.click({ timeout: 1000 }).catch(() => {})
      await page.waitForTimeout(400)
    }
    await expect(saves).toBeVisible()
    // No dive at all: every shot goes in, and the server scores it.
    const result = page.getByRole('region', { name: 'Shoot-out result' })
    await expect(result).toBeVisible({ timeout: 60_000 })
    await expect(result.getByText(/^\d–5$/)).toBeVisible()
    await result.getByRole('link', { name: 'Back to the cup' }).click()
    await expect(page.getByRole('list', { name: 'Results' }).getByText(/^1–1 \(\d–5 pens\)$/)).toBeVisible()
  })

  test('a shoot-out can be settled on ratings instead', async ({ page }) => {
    await foundClub(page)
    await tools(page, 'cupNow')
    await tools(page, 'cupDraw')
    await page.goto('/league?tab=cups')
    await page.getByRole('region', { name: 'Today\'s tie' }).getByRole('button', { name: 'Settle it on ratings' }).click()
    await expect(page.getByRole('list', { name: 'Results' }).getByText('1–1, on ratings')).toBeVisible()
  })

  test('the All-Comers Cup: enter for the fee, play ties against made-up sides, and a cup line-up inside the rule', async ({ page }) => {
    await foundClub(page)
    await tools(page, 'fillBench')
    await page.evaluate(() => {
      window.__pixelPitchPlaytest!.climb(2)
      window.__pixelPitchPlaytest!.grant({ coins: 50_000 })
    })
    await page.goto('/league?tab=cups')
    const card = page.getByRole('region', { name: 'All-Comers Cup' })
    await expect(card.getByRole('region', { name: 'This week\'s rule' })).toBeVisible()
    await card.getByRole('button', { name: /^Enter for [\d,]+ coins$/ }).click()
    // Entering opens the cup's own page: the cup team, and the first tie's opponent, drawn already.
    await expect(page).toHaveURL(/\/cup\/all-comers$/)
    await expect(page.getByRole('region', { name: 'Your cup team' })).toBeVisible()
    const next = page.getByRole('region', { name: 'Next opponent' })
    await expect(next.getByText('Tie 1 · next opponent')).toBeVisible()
    const drawn = (await next.locator('.font-display').first().textContent()) ?? ''
    await expect(next.getByRole('region', { name: 'Tactics' }).getByText(/to go through/).first()).toBeVisible()

    // The tie is played against the side drawn, told as a match, then back to the cup.
    await page.getByRole('button', { name: 'Play the next tie (2 left today)' }).click()
    await expect(page).toHaveURL(/\/cup\/tie$/)
    await expect(page.getByRole('region', { name: 'Scoreboard' }).getByText(drawn)).toBeVisible()
    await page.getByRole('button', { name: 'Skip to full time' }).click()
    await expect(page.getByRole('region', { name: 'Tie result' }).getByText(/^(Won|Lost) \d+–\d+/)).toBeVisible()
    await page.getByRole('button', { name: 'Back to the cup' }).click()
    await expect(page).toHaveURL(/\/cup\/all-comers$/)
    const results = page.getByRole('list', { name: 'All-Comers results' })
    await expect(results.getByRole('listitem')).toHaveCount(1)

    // Two ties a day: after the second, the button says so instead of letting the server refuse it.
    await page.getByRole('button', { name: 'Play the next tie (1 left today)' }).click()
    await page.getByRole('button', { name: 'Skip to full time' }).click()
    await page.getByRole('button', { name: 'Back to the cup' }).click()
    await expect(results.getByRole('listitem')).toHaveCount(2)
    // Out of ties: when they come back, counting down, in place of the button.
    const back = page.getByRole('status', { name: 'Next tie' })
    await expect(back.getByText(/^Next tie in (\d+h \d{2}m|\d+:\d{2})$/)).toBeVisible()
    await expect(back.getByText(/^Ties come back at \d{2}:\d{2} every day\.$/)).toBeVisible()
    await expect(page.getByRole('button', { name: /^Play the next tie/ })).toHaveCount(0)
    // The next side's strength against ours, to one place at most: never float noise.
    await expect(page.getByRole('region', { name: 'Next opponent' }).getByText(/^(Even|[+\u2212]\d+(\.\d)? (stronger|weaker))$/)).toBeVisible()
    await expect(page.getByRole('list', { name: 'All-Comers board' }).getByText('Harbour Town')).toBeVisible()

    await page.getByRole('link', { name: 'Change the cup team' }).click()
    await expect(page).toHaveURL(/\/cup\/all-comers\/lineup$/)
    await expect(page.getByText('Meets this week\'s rule.')).toBeVisible()
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByText('Cup line-up saved.')).toBeVisible()
    await expect(page).toHaveURL(/\/cup\/all-comers$/)
  })
})
