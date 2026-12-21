import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

/**
 * The app against its practice room (mock mode): the real client and the real rules, with pretend players in the
 * browser. No server is needed.
 */
async function startRoom(page: Page, name = 'Beth') {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start a new room' }).click()
  await expect(page).toHaveURL(/\/r\/[A-Z]{5}$/)
  await page.getByLabel('Your name').fill(name)
  await page.getByRole('group', { name: 'Pictures' }).getByRole('button').first().click()
  await page.getByRole('checkbox', { name: /18 or over/ }).check()
  await expect(page.getByRole('heading', { name: 'Create your room' })).toBeVisible()
  await page.getByRole('button', { name: 'Create the room' }).click()
  await expect(page.getByRole('button', { name: `${name}, you, host. Options` })).toBeVisible()
}

test.describe('Muddle Club smoke @smoke', () => {
  test('home offers a code box and a new room', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByLabel('Room code')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Start a new room' })).toBeVisible()
    const viewport = await page.locator('meta[name="viewport"]').getAttribute('content')
    expect(viewport).toContain('viewport-fit=cover')
  })

  test('a code nobody has says so', async ({ page }) => {
    await page.goto('/r/ZZZZZ')
    await expect(page.getByRole('heading', { name: 'No room with that code' })).toBeVisible()
  })

  test('the join screen names the host and refuses until the box is ticked', async ({ page }) => {
    await page.goto('/')
    await page.getByLabel('Room code').fill('bktrm')
    await page.getByRole('button', { name: 'Join room' }).click()
    await expect(page.getByRole('heading', { name: 'Sam\'s room' })).toBeVisible()
    await page.getByLabel('Your name').fill('Beth')
    await expect(page.getByRole('button', { name: 'Join the room' })).toHaveAttribute('aria-disabled', 'true')
  })

  test('the rules and privacy pages open without a room', async ({ page }) => {
    await page.goto('/rules')
    await expect(page.getByRole('heading', { name: 'Room rules' })).toBeVisible()
    await page.goto('/privacy')
    await expect(page.getByRole('heading', { name: 'Privacy' })).toBeVisible()
  })
})

test.describe('A room @room', () => {
  test('keeps the seat when the page is loaded again', async ({ page }) => {
    await startRoom(page)
    await expect(page.getByText('4 of 12')).toBeVisible({ timeout: 20_000 })
    await page.reload()
    await expect(page.getByRole('button', { name: 'Beth, you, host. Options' })).toBeVisible()
    await expect(page.getByText('4 of 12')).toBeVisible()
  })

  test('plays a whole Quick Quiz to the final scores', async ({ page }) => {
    test.setTimeout(240_000)
    await startRoom(page)
    await expect(page.getByText('4 of 12')).toBeVisible({ timeout: 20_000 })
    // Tapping a game opens its settings; Start is under it.
    await page.getByRole('button', { name: /Quick Quiz/ }).click()
    await page.getByRole('button', { name: 'Start game' }).click()

    const answers = page.getByRole('group', { name: 'Answers' }).getByRole('button')
    const scores = page.getByRole('list', { name: 'Scores for this game' })
    const next = page.getByRole('button', { name: /^(Next question|Final scores)$/ })
    await expect(async () => {
      if (await scores.isVisible())
        return
      // On the relaxed pace the host (Beth) taps Next after each answer.
      if (await next.isVisible())
        await next.click({ timeout: 1_000 }).catch(() => {})
      const first = answers.first()
      if (await first.isVisible() && await first.getAttribute('aria-disabled') === null)
        await first.click({ timeout: 1_000 }).catch(() => {})
      throw new Error('Still playing')
    }).toPass({ timeout: 220_000, intervals: [400] })

    await expect(scores.getByRole('listitem')).toHaveCount(4)
    await expect(scores.getByText('Beth (you)')).toBeVisible()
    await expect(page.getByText(/room points/).first()).toBeVisible()
    await page.getByRole('button', { name: 'Back to room' }).click()
    await expect(page.getByRole('heading', { name: 'Room scores' })).toBeVisible()
    await expect(page.getByText('Tap a game to set it up and start.')).toBeVisible()
  })

  test('plays The Last Roastie to the final scores, picking a dish every round', async ({ page }) => {
    test.setTimeout(240_000)
    await startRoom(page)
    await expect(page.getByText('4 of 12')).toBeVisible({ timeout: 20_000 })
    await page.getByRole('button', { name: /The Last Roastie/ }).click()
    await page.getByRole('button', { name: 'Start game' }).click()

    const dishes = page.getByRole('group', { name: 'The menu' }).getByRole('button')
    const scores = page.getByRole('list', { name: 'Scores for this game' })
    const next = page.getByRole('button', { name: /^(Next round now|Final scores now)$/ })
    let picked = 0
    await expect(async () => {
      if (await scores.isVisible())
        return
      const first = dishes.first()
      if (await first.isVisible() && await first.getAttribute('aria-pressed') === 'false' && await dishes.locator('[aria-pressed="true"]').count() === 0) {
        await first.click({ timeout: 1_000 }).then(() => picked++).catch(() => {})
      }
      else if (await next.isVisible()) {
        await next.click({ timeout: 1_000 }).catch(() => {})
      }
      throw new Error('Still playing')
    }).toPass({ timeout: 220_000, intervals: [400] })

    expect(picked).toBeGreaterThan(0)
    await expect(scores.getByRole('listitem')).toHaveCount(4)
    await expect(scores.getByText('Beth (you)')).toBeVisible()
  })

  test('plays Define "In a Minute" to the final scores, answering and guessing', async ({ page }) => {
    test.setTimeout(240_000)
    await startRoom(page)
    await expect(page.getByText('4 of 12')).toBeVisible({ timeout: 20_000 })
    await page.getByRole('button', { name: /In a Minute/ }).click()
    await page.getByRole('button', { name: 'Start game' }).click()

    const lock = page.getByRole('button', { name: /^Lock in my (answer|guess)$/ })
    const next = page.getByRole('button', { name: /^(Next question|Final scores)$/ })
    const scores = page.getByRole('list', { name: 'Scores for this game' })
    let locked = 0
    await expect(async () => {
      if (await scores.isVisible())
        return
      if (await lock.isVisible())
        await lock.click({ timeout: 1_000 }).then(() => locked++).catch(() => {})
      else if (await next.isVisible())
        await next.click({ timeout: 1_000 }).catch(() => {})
      throw new Error('Still playing')
    }).toPass({ timeout: 220_000, intervals: [400] })

    expect(locked).toBeGreaterThan(0)
    await expect(scores.getByRole('listitem')).toHaveCount(4)
  })
})
