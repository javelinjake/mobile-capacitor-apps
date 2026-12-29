import type { Save } from '@ld/the-queue-core'
import type { Page } from '@playwright/test'
import type { GameSession } from '../../src/lib/game/session'

declare global {
  // The hook App.tsx puts on test builds.
  // eslint-disable-next-line vars-on-top
  var __theQueueTesting: GameSession
}

/** Opens the app and waits for the save to be read. */
export async function open(page: Page, path = '/') {
  await page.goto(path)
  await page.waitForFunction(() => globalThis.__theQueueTesting?.getView().status === 'ready')
}

/** Changes the save the way the testing panel does. */
export async function change(page: Page, { queue = {}, ...save }: Partial<Omit<Save, 'queue'>> & { queue?: Partial<Save['queue']> }) {
  await page.evaluate(([queuePart, savePart]) => {
    globalThis.__theQueueTesting.replace(before => ({ ...before, ...savePart, queue: { ...before.queue, ...queuePart } }))
  }, [queue, save] as const)
}

export const saveOf = (page: Page) => page.evaluate(() => globalThis.__theQueueTesting.getView().save)

/** How many times faster time goes. */
export const setSpeed = (page: Page, times: number) => page.evaluate(speed => globalThis.__theQueueTesting.setSpeed(speed), times)
