import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

/** The one file the whole game comes in. */
const GAME = '**/app/the-game*'
const start = (page: Page) => page.getByRole('button', { name: 'Start' })
/**
 * The rest of the game is here. The development server sends it as some 1,500 files, and the first time it has to make them
 * all, so this waits as long as the whole test may take: none of these is about how long.
 */
const theGameToCome = (page: Page) => start(page).waitFor()
const nameAt = async (page: Page) => (await page.getByRole('heading', { level: 1 }).boundingBox())!

for (const [way, turn] of [['upright', false], ['sideways', true]] as const) {
  test(`the name is where the title will have it, ${way}`, async ({ page }) => {
    // 1. Set up: a slow connection, so the first screen is all there is
    const { width, height } = page.viewportSize()!
    if (turn)
      await page.setViewportSize({ width: height, height: width })
    let arrive = () => {}
    const held = new Promise<void>(resolve => void (arrive = resolve))
    await page.route(GAME, async (route) => {
      await held
      await route.continue()
    })
    await page.goto('/')
    await expect(page.getByText('Still printing the village…')).toBeVisible()
    const before = await nameAt(page)

    // 2. Do one thing: let the rest of the game come
    arrive()
    await theGameToCome(page)

    // 3. Check: it has not moved
    expect(await nameAt(page)).toEqual(before)
  })
}

test('with no signal there are words and a button, and it opens when the signal is back', async ({ page, context }) => {
  // 1. Set up: a first visit where the game does not come, and then no signal at all
  await page.route(GAME, route => route.abort())
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('The village hasn’t turned up.')
  await context.setOffline(true)
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('alert')).toContainText('Still no sign of it.')

  // 2. Do one thing: try again once there is a signal
  await context.setOffline(false)
  await page.unroute(GAME)
  await page.getByRole('button', { name: 'Try again' }).click()

  // 3. Check: the title page
  await theGameToCome(page)
})
