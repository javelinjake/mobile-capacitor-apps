import type { Pace, RobotLap, ROBOTS } from '@ld/one-lap-core'
import type { Page } from '@playwright/test'
import { SEASONS_MADE } from '@ld/one-lap-content'
import { driveWithRobot, ROBOTS as robots } from '@ld/one-lap-core'
import { expect } from '@playwright/test'

/** Eighteen minutes past six on Christmas Eve: 5 hours and 41 minutes left. */
export const CHRISTMAS_EVE = Date.UTC(2026, 11, 24, 18, 18, 30)
export const TODAY = '2026-12-24'

interface Start {
  /** The pretend server's clock when the app opens. */
  at?: number
  /** Somebody new: no name, no group and no laps. Otherwise you are Jo, in The Paddock with six mates. */
  isAlone?: boolean
  /** Has steered before, so goes straight to the track. */
  isTaught?: boolean
  path?: string
}

/** Opens the app at a time and place, once: a later `goto` in the same test carries on from there. */
export async function openApp(page: Page, { at = CHRISTMAS_EVE, isAlone = false, isTaught = true, path = '/' }: Start = {}) {
  await page.addInitScript(({ at, isAlone, isTaught }) => {
    if (sessionStorage.getItem('one-lap-mock-clock'))
      return
    sessionStorage.setItem('one-lap-mock-clock', `${at} ${Date.now()}`)
    if (isAlone)
      sessionStorage.setItem('one-lap-mock-start', 'alone')
    if (isTaught)
      localStorage.setItem('one-lap-steering', 'seen')
  }, { at, isAlone, isTaught })
  await page.goto(path)
}

/** Works out a lap of a day's track here, in Node, the way the server would. */
export function writtenLap(day: string, robot: keyof typeof ROBOTS = 'quick', pace: Pace = 'normal'): RobotLap & { steps: number } {
  const { points } = SEASONS_MADE['winter-2026']!.find(track => track.day === day)!
  const lap = driveWithRobot({ points }, robots[robot], pace)
  return { ...lap, steps: lap.steps! }
}

/** Makes every lap from here on steer itself, `hurry` times faster than life. */
export async function steerWith(page: Page, { changes }: Pick<RobotLap, 'changes'>, hurry = 30) {
  await page.waitForFunction(() => '__oneLapPlaytest' in globalThis)
  await page.evaluate(([changes, hurry]) => {
    (globalThis as unknown as { __oneLapPlaytest: { drive: (how: object) => void } }).__oneLapPlaytest.drive({ changes, hurry })
  }, [changes, hurry] as const)
}

/** From the line, round the track, to the result. */
export async function driveLap(page: Page, lap: Pick<RobotLap, 'changes'>) {
  const again = page.getByRole('button', { name: 'Again', exact: true })
  await expect(again.or(page.getByTestId('clock'))).toBeVisible()
  await steerWith(page, lap)
  if (await again.isVisible())
    await again.click()
  else
    await page.keyboard.press('Space')
  await expect(page.getByTestId('clock')).toBeHidden()
  await expect(again).toBeVisible()
}

/** What the pretend server is holding. */
export function world(page: Page) {
  return page.evaluate(() => JSON.parse(sessionStorage.getItem('one-lap-mock-world') ?? 'null') as {
    me: { name: string | null, colour: string, seasons: string[] }
    crews: Array<{ name: string, code: string }>
    laps: Array<{ day: string, pace: string, steps: number, isLate: boolean, isAfter: boolean }>
  } | null)
}
