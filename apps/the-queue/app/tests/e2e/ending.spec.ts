import type { Save } from '@ld/the-queue-core'
import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'
import { change, open, saveOf } from './player'

const TICKET = { wanted: 'A sit down', waited: 17_820, rumours: ['bus', 'cheese'] } as const satisfies Save['ticket']

/** Everybody's here: all the way round, after 4 hours 57 minutes. */
async function finishTheQueue(page: Page, save: Partial<Omit<Save, 'queue'>>) {
  await open(page)
  await change(page, {
    paid: true,
    away: null,
    ...save,
    queue: { place: 6, people: 70_000_000, played: 17_820, reached: [0, 60, 360, 1080, 2600, 6900, 17_820], rumours: ['bus', 'cheese'] },
  })
}

/** Closes the app and opens it again. */
const closeAndOpen = (page: Page) => open(page)

test('goes from the last line to the door, the clerk, the ticket and the back of the queue', async ({ page }) => {
  test.setTimeout(60_000)
  // 1. Set up: four of the last five lines have been said
  await finishTheQueue(page, { step: 'round', said: [0, 1, 2, 3] })
  await expect(page.getByText('It’s very quiet up here.')).toBeVisible()
  await expect(page.getByText('Hang on. That’s the door.')).toBeVisible({ timeout: 8_000 })
  // 2. Nothing happens for a bit. Then it's your turn
  await expect(page.getByRole('heading', { name: 'You’re next' })).toBeVisible({ timeout: 12_000 })
  await expect(page.getByText('4 hours 57. All 70 million are behind you.')).toBeVisible()
  await page.getByRole('button', { name: 'Go in' }).click()
  // 3. Tell her what you wanted
  await expect(page.getByRole('heading', { name: '“Sorry about the wait. What was it you wanted?”' })).toBeVisible()
  await page.getByLabel('Tell her').fill('  A sit   down ')
  await page.getByRole('button', { name: 'That, please' }).click()
  // 4. She stamps it
  await expect(page.getByText('She’s already looking past you.')).toBeVisible()
  await expect(page.getByText('No. 70,000,001')).toBeVisible()
  await expect(page.getByText('A sit down')).toBeVisible()
  await expect(page.getByText('4 hours 57 minutes')).toBeVisible()
  await expect(page.getByText('A bus, cheese')).toBeVisible()
  // 5. Join the back: the walk down the queue starts at the door
  await page.getByRole('button', { name: 'Join the back' }).click()
  await expect(page.getByText('Lewis Digital')).toBeAttached()
  await expect.poll(async () => (await saveOf(page)).walked).toBeGreaterThan(0)
  // 6. Nearly at the end of it, there are four people outside a door
  await change(page, { step: 'after', walked: 0 })
  await change(page, { step: 'credits', walked: 0.98 })
  await expect(page.getByText('Four people are waiting outside a door.')).toBeVisible()
  await expect(page.getByText('You know what for.')).toBeVisible()
})

test('says Nothing, thanks to somebody who typed nothing', async ({ page }) => {
  await finishTheQueue(page, { step: 'clerk' })
  await page.getByRole('button', { name: 'That, please' }).click()
  await expect(page.getByText('Nothing, thanks')).toBeVisible()
})

test('opens on the same step again, wherever the app was closed', async ({ page }) => {
  const steps: [Save['step'], string][] = [
    ['round', 'All the way round'],
    ['quiet', 'All the way round'],
    ['next', 'You’re next'],
    // It's only dark for a second and a half, so it gets there by itself.
    ['dark', 'What was it you wanted?'],
    ['clerk', 'What was it you wanted?'],
    ['stamp', 'No. 70,000,001'],
    ['ticket', 'She’s already looking past you.'],
    ['credits', 'Somebody’s uncle'],
    ['after', 'You know what for.'],
  ]
  for (const [step, words] of steps) {
    // 1. Set up: this far into the ending
    await finishTheQueue(page, { step, ticket: TICKET, draft: 'A sit d', walked: 0.17 })
    // 2. Close the app and open it
    await closeAndOpen(page)
    // 3. The same place, with nothing lost
    await expect(page.getByText(words).first()).toBeAttached()
    expect((await saveOf(page)).ticket).toEqual(TICKET)
  }
})

test('keeps what they were in the middle of telling her', async ({ page }) => {
  await finishTheQueue(page, { step: 'clerk' })
  await page.getByLabel('Tell her').fill('A sit d')
  await closeAndOpen(page)
  await expect(page.getByLabel('Tell her')).toHaveValue('A sit d')
})

test('carries on down the queue from where they were in the credits', async ({ page }) => {
  await finishTheQueue(page, { step: 'credits', ticket: TICKET, walked: 0.5 })
  await closeAndOpen(page)
  expect((await saveOf(page)).walked).toBeGreaterThanOrEqual(0.5)
  await expect(page.getByText('A gull’s pushed in.')).toBeInViewport()
})

test('starts again with four people outside, and keeps the ticket and what was paid for', async ({ page }) => {
  // 1. Set up: after the ending
  await finishTheQueue(page, { step: 'after', ticket: TICKET })
  // 2. Look at the ticket, come back, and start again
  await page.getByRole('button', { name: 'My ticket' }).click()
  await expect(page.getByText('A sit down')).toBeVisible()
  await page.getByRole('button', { name: 'Join the back' }).click()
  await page.getByRole('button', { name: 'Start again' }).click()
  // 3. A new queue, and nothing they own has gone
  await expect(page.getByRole('button', { name: /Won’t be long now/ })).toBeVisible()
  const save = await saveOf(page)
  expect(save.queue.people).toBeLessThan(10)
  expect(save.queue.rumours).toEqual([])
  expect(save).toMatchObject({ step: 'playing', ticket: TICKET, paid: true })
})

test('shares the ticket as a picture', async ({ page }) => {
  // 1. Set up: a stamped ticket, on a browser with no share sheet
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'share', { value: undefined }))
  await finishTheQueue(page, { step: 'ticket', ticket: TICKET })
  // 2. Share it
  const picture = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Share my ticket' }).click()
  // 3. It's a picture of the ticket
  expect((await picture).suggestedFilename()).toBe('my-ticket.png')
  await expect(page.getByText('Saved your ticket as a picture.')).toBeVisible()
})
