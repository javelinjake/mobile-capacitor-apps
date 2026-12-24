import type { Page } from '@playwright/test'
import { test as base, expect } from '@playwright/test'

/** Every screen with a first-visit pop-up (`ScreenId` in the app's `lib/screen-help.ts`). */
const SCREENS = ['club', 'packs', 'squad', 'arcade', 'league', 'cups', 'crews', 'stadium', 'grounds', 'goals', 'shop', 'chances', 'transfers', 'academy', 'gauntlet']

/**
 * Every test runs as on a normal modern phone. The app's low-effects mode switches on by itself for a device with
 * four cores or fewer, which includes GitHub's runners, and then shows the whole written match report at once with
 * no Skip button. Tests that want a weak device call `weakDevice(page)`.
 */
export const test = base.extend<{ strongDevice: void, screenIntros: boolean, introsSeen: void, welcomeScreen: boolean, welcomeSeen: void }>({
  strongDevice: [async ({ context }, use) => {
    await context.addInitScript(() => {
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8, configurable: true })
      Object.defineProperty(navigator, 'deviceMemory', { get: () => 8, configurable: true })
    })
    await use()
  }, { auto: true }],
  // Each main screen's first-visit pop-up, seen already, so a test about something else is not met by one on every
  // screen. A test about the pop-ups sets `screenIntros: true`. Only on a fresh device: a test that turns the hints
  // off or back on keeps its choice across reloads.
  screenIntros: [false, { option: true }],
  introsSeen: [async ({ context, screenIntros }, use) => {
    if (!screenIntros) {
      await context.addInitScript((intros) => {
        if (localStorage.getItem('pp-hints') === null)
          localStorage.setItem('pp-hints', JSON.stringify({ off: false, tapped: [], intros }))
      }, SCREENS)
    }
    await use()
  }, { auto: true }],
  // The welcome screen of first choices, seen already, so a new device goes straight to founding a club. A test about
  // the welcome screen sets `welcomeScreen: true`.
  welcomeScreen: [false, { option: true }],
  welcomeSeen: [async ({ context, welcomeScreen }, use) => {
    if (!welcomeScreen)
      await context.addInitScript(() => localStorage.setItem('pp-welcome', 'seen'))
    await use()
  }, { auto: true }],
})
export { expect }

/** Reports a weak phone (two cores, 2 GB) from the next page load on, so low-effects mode turns on. */
export async function weakDevice(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 2, configurable: true })
    Object.defineProperty(navigator, 'deviceMemory', { get: () => 2, configurable: true })
  })
}

export const HOUR = 60 * 60 * 1000

export async function signIn(page: Page, email: string) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill('secret')
  await page.getByRole('button', { name: 'Sign in' }).click()
}

/** A first launch: no sign-in, the device gets its own account and the player lands on founding a club. */
export async function guest(page: Page) {
  await page.goto('/')
  await expect(page).toHaveURL(/\/onboarding/)
}

/** On the first match's intro (five-a-side, your squad is ready): starts the match. */
export async function kickOff(page: Page) {
  await expect(page.getByText('Your first match')).toBeVisible()
  await page.getByRole('button', { name: 'Kick off' }).click()
}

/** Skips the first match to full time, letting its penalty play (it ends level). */
export async function letDebutPlay(page: Page) {
  await page.getByRole('button', { name: 'Skip to full time' }).click()
  await page.getByRole('region', { name: 'Live moment' }).getByRole('button', { name: 'Let it play' }).click()
}

/** Founds a club, watches nothing of the debut (skips it) and lands on the squad, as a new player would. */
export async function foundClub(page: Page, name = 'Harbour Town') {
  await guest(page)
  await page.getByLabel('Club name').fill(name)
  await page.getByRole('radio', { name: 'Blue and white' }).click()
  await page.getByRole('button', { name: 'Found the club' }).click()
  await expect(page).toHaveURL(/\/match\/-1/)
  await kickOff(page)
  await letDebutPlay(page)
  await page.getByRole('button', { name: 'Meet your squad' }).click()
  await expect(page).toHaveURL(/\/squad/)
  await page.getByRole('button', { name: 'Got it' }).click()
}

/**
 * Marks Getting started done in the mock's save, as a first session would (a pack opened, a player signed, an arcade
 * play, the day's reward, and the quest chain's guided steps claimed, or only the first `steps` of them), so every tab
 * shows its own count again. Reload or navigate afterwards.
 */
export async function finishFirstSteps(page: Page, steps = 6) {
  await page.evaluate((claimed) => {
    const store = [sessionStorage, localStorage].find(entry => Object.keys(entry).some(key => key.startsWith('pp-mock-club:')))!
    const key = Object.keys(store).find(entry => entry.startsWith('pp-mock-club:'))!
    const saved = JSON.parse(store.getItem(key)!)
    const { state } = saved.club
    state.packsOpened = Math.max(1, state.packsOpened)
    state.arcade.bests = { ...state.arcade.bests, 'kick:1': Math.max(1, state.arcade.bests['kick:1'] ?? 0) }
    state.calendar.lastClaimDay = Math.max(0, state.calendar.lastClaimDay)
    state.quests.claimed = ['open-pack', 'sign', 'first-match', 'arcade', 'calendar', 'first-stand'].slice(0, claimed)
    const owned = new Set(saved.cards.map((card: { playerId: string }) => card.playerId))
    for (let number = 1; saved.cards.length < 7; number++) {
      const playerId = `p${String(number).padStart(3, '0')}`
      if (!owned.has(playerId))
        saved.cards.push({ id: String(saved.nextCardId++), playerId, stars: 1, trained: 0, copies: 0 })
    }
    store.setItem(key, JSON.stringify(saved))
  }, steps)
}

/** The mock game runs on a clock Playwright can move. */
export async function advanceClock(page: Page, ms: number) {
  await page.evaluate(by => window.__pixelPitchClock!.advance(by), ms)
}

export const tab = (page: Page, name: string) => page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name })

/** The club screen's To do list, opened out so every row is there whatever else is waiting. */
export async function todoList(page: Page) {
  const list = page.getByRole('region', { name: 'To do' })
  await expect(list.getByRole('listitem').first()).toBeVisible()
  const all = list.getByRole('button', { name: /^Show all/ })
  if (await all.isVisible())
    await all.click()
  return list
}

/** Settings is behind the button in the header of the tab screens, not a tab of its own. */
export async function openSettings(page: Page) {
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
}

/**
 * In the warm-up sheet: plays whichever arcade game it picked for the match, to the end. It taps the big button of a
 * timing game (Kick Timer, the penalties) when there is one, and otherwise lets the game run out (the ball drops, a
 * defender tackles, the shots go in), so it works for every game. Returns the sheet, showing the result.
 */
export async function playWarmup(page: Page) {
  const sheet = page.getByRole('dialog', { name: 'Warm-up' })
  await sheet.getByRole('button', { name: /^Warm up: play / }).click()
  const result = sheet.getByLabel('Warm-up result')
  const tap = sheet.getByRole('button', { name: /^(KICK!|SHOOT!)$/ })
  for (let tries = 0; tries < 160 && !(await result.isVisible()); tries++) {
    // A short wait: the play may end at any moment, taking the button with it, and then this is simply false.
    if (await tap.isEnabled({ timeout: 300 }).catch(() => false))
      await tap.click({ timeout: 1000 }).catch(() => {})
    await page.waitForTimeout(400)
  }
  await expect(result).toBeVisible()
  return sheet
}
