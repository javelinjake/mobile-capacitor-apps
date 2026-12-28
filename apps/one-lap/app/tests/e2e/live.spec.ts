import { lapWords } from '@ld/one-lap-core'
import { expect, test } from '@playwright/test'
import { writtenLap } from './driver'

// Runs the app against the real api app and database. Start them first:
//   pnpm db:dev    (or pnpm db:up)
//   pnpm --filter @ld/api-one-lap cms:migrate && pnpm --filter @ld/api-one-lap cms:tracks && pnpm --filter @ld/api-one-lap dev
//   E2E_LIVE=1 VITE_DATA_MODE=live pnpm --filter @ld/app-one-lap test:e2e live
test.skip(!process.env.E2E_LIVE, 'Needs the api app. Set E2E_LIVE=1 to run.')

interface Table { me: { id: string, name: string | null }, laps: Array<{ userId: string, steps: number }>, crews: Array<{ name: string, code: string }> }

test('two people in one group race a real lap, and the link opens it @live', async ({ page, browser, baseURL }) => {
  // The car gets round by itself in about 40 seconds if nobody steers, so this needs no help from the game.
  test.setTimeout(150_000)
  let table: Table | null = null
  let token = ''
  page.on('response', async (response) => {
    if (response.url().endsWith('/api/race/lap') && response.ok())
      table = await response.json() as Table
    if (response.url().endsWith('/api/race/share') && response.ok())
      token = (await response.json() as { token: string }).token
  })
  await page.goto('/')
  await page.getByRole('link', { name: 'Race your mates' }).click()
  await page.getByLabel('What do your mates call you?').fill('Ada')
  await page.getByLabel('What’s it called?').fill('Live lot')
  await page.getByRole('button', { name: 'Send the link' }).click()
  await page.getByRole('button', { name: /^Live lot/ }).click()
  const code = (await page.locator('strong').filter({ hasText: /^live-/i }).textContent())!
  await page.getByRole('button', { name: 'Close' }).click()

  // Somebody else, on their own phone, follows the link in.
  const second = await (await browser.newContext({ baseURL: baseURL! })).newPage()
  await second.goto(`/join/${code}`)
  await second.getByLabel('What do your mates call you?').fill('Grace')
  await second.getByRole('button', { name: 'Join' }).click()
  await expect(second.getByRole('button', { name: 'Drive' })).toBeVisible()

  await page.goto('/')
  await page.getByRole('button', { name: 'Drive' }).click()
  await page.getByRole('button', { name: 'Got it' }).click()
  await page.keyboard.press('Space')
  await expect(page.getByRole('heading', { name: 'First lap in' })).toBeVisible({ timeout: 100_000 })
  const time = (await page.getByTestId('result-time').textContent())!
  // The server drove it again from the steering alone, and got the same.
  await expect.poll(() => table?.laps.map(lap => lapWords(lap.steps))).toEqual([time])

  await second.reload()
  await second.getByRole('link', { name: 'Today’s table' }).click()
  await expect(second.getByRole('button', { name: /^\d+\s*Ada/ })).toContainText(time)
  await expect(second.getByRole('button', { name: 'Race Ada’s ghost' })).toBeVisible()

  await page.getByRole('button', { name: 'Send it to the group' }).click()
  await expect(page.getByRole('heading', { name: 'Send it to the group' })).toBeVisible()
  await expect.poll(() => token).not.toBe('')
  await second.goto(`/lap/${token}`)
  await expect(second.getByRole('heading', { name: 'Ada did it in' })).toBeVisible()
  await expect(second.getByText(time)).toBeVisible()

  // Everything an account had goes with it.
  await page.goto('/privacy')
  await page.getByRole('button', { name: 'Delete my account' }).click()
  await page.getByRole('button', { name: 'Delete it' }).click()
  await expect(page.getByText('No lap yet')).toBeVisible()
  await expect(async () => {
    await second.goto('/table')
    await expect(second.getByText('Nobody’s been round yet. You could be first.')).toBeVisible({ timeout: 2000 })
  }).toPass({ timeout: 20_000 })
})

test('a star on the real server opens the next level, and a mate finds you on it @live', async ({ page, browser, baseURL }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Race your mates' }).click()
  await page.getByLabel('What do your mates call you?').fill('Hedy')
  await page.getByLabel('What’s it called?').fill('Levels lot')
  await page.getByRole('button', { name: 'Send the link' }).click()
  await page.getByRole('button', { name: /^Levels lot/ }).click()
  const code = (await page.locator('strong').filter({ hasText: /^levels-/i }).textContent())!

  // The steering of a quick lap, sent the way the app sends one. The live app has nothing in it that can steer for a test.
  const send = (track: string) => page.evaluate(async ({ track, changes }) => {
    const answer = await fetch('/api/race/lap', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() }, body: JSON.stringify({ track, pace: 'normal', changes }) })
    return answer.status
  }, { track, changes: writtenLap(track).changes })
  expect(await send('village-2')).toBe(403)
  expect(await send('village-1')).toBe(200)
  expect(await send('village-2')).toBe(200)
  await page.goto('/levels')
  await expect(page.getByRole('listitem').filter({ hasText: '2. The Green' }).getByRole('img', { name: '3 of 3 stars' })).toBeVisible()
  await page.getByRole('button', { name: 'Drive Phone Box Bend' }).click()
  await page.getByRole('button', { name: 'Got it' }).click()
  await expect(page.getByText('Village Cup 3, lap 1')).toBeVisible()

  const second = await (await browser.newContext({ baseURL: baseURL! })).newPage()
  await second.goto(`/join/${code}`)
  await second.getByLabel('What do your mates call you?').fill('Joan')
  await second.getByRole('button', { name: 'Join' }).click()
  await second.getByRole('link', { name: 'Levels' }).click()
  await expect(second.getByRole('listitem').filter({ hasText: '2. The Green' })).toContainText('Hedy has driven it')
  await second.getByRole('button', { name: 'Drive Church Lane' }).click()
  await second.getByRole('button', { name: 'Got it' }).click()
  await expect(second.getByRole('listitem').filter({ hasText: 'Hedy' })).toContainText(lapWords(writtenLap('village-1').steps))
})
