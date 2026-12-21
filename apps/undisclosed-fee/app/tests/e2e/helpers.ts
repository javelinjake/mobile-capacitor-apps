import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

// What the journeys share: playing the five, starting a league, and a record of everything the screen showed.

/** For a journey that is not about the how-to-play cards: this phone has already seen them. */
export async function seenHowToPlay(page: Page) {
  await page.addInitScript(() => localStorage.setItem('uf-how-to-play', 'seen'))
}

export async function signAll(page: Page) {
  for (let index = 1; index <= 5; index++) {
    await expect(page.getByText(`Question ${index} of 5`)).toBeVisible()
    const box = page.getByRole('combobox', { name: 'Your answer' })
    await box.fill('Ala')
    await page.getByRole('option').first().click()
    await expect(page.getByRole('status').filter({ hasText: /Fee/ })).toBeVisible()
    if (index < 5)
      await page.getByRole('button', { name: 'Next question' }).click()
  }
}

/** Starts a league. The first one also asks for the player's display name. */
export async function startLeague(page: Page, name: string, displayName?: string) {
  await page.goto('/leagues/new')
  if (displayName) {
    await page.getByRole('textbox', { name: 'Display name' }).fill(displayName)
    await page.getByRole('button', { name: 'That\'s me' }).click()
  }
  await page.getByRole('textbox', { name: 'League name' }).fill(name)
  await page.getByRole('button', { name: 'Start the league' }).click()
  await page.getByRole('button', { name: 'Got it' }).click()
}

/** The player has played, is in the named leagues, and each league has three computer mates. */
export async function playedInLeagues(page: Page, leagues: string[]) {
  await seenHowToPlay(page)
  await page.goto('/play')
  await signAll(page)
  for (const [index, name] of leagues.entries())
    await startLeague(page, name, index === 0 ? 'Jake' : undefined)
  await page.goto('/settings')
  await page.getByText('Add computer mates').click()
  await expect(page.getByText('Mates added')).toBeVisible()
}

export interface Frame {
  text: string
  /** A loading panel that fills the screen was up. */
  fullScreenLoading: boolean
}

/**
 * Records the screen at every change to the page, from now on and through any reload: a state drawn for a single
 * frame is still caught. Read it back with `frames`.
 */
export async function recordFrames(page: Page) {
  const record = () => {
    const frames: Frame[] = []
    const snap = () => {
      const text = document.body?.textContent?.replace(/\s+/g, ' ') ?? ''
      const fullScreenLoading = [...document.querySelectorAll<HTMLElement>('[role=status]')].some(status => status.getBoundingClientRect().height >= window.innerHeight * 0.9)
      const last = frames.at(-1)
      if (!last || last.text !== text || last.fullScreenLoading !== fullScreenLoading)
        frames.push({ text, fullScreenLoading })
    }
    snap()
    new MutationObserver(snap).observe(document, { childList: true, subtree: true, characterData: true })
    ;(window as unknown as { __frames: Frame[] }).__frames = frames
  }
  await page.addInitScript(record)
  await page.evaluate(record)
}

export function frames(page: Page): Promise<Frame[]> {
  return page.evaluate(() => (window as unknown as { __frames: Frame[] }).__frames)
}
