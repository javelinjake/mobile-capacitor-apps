import type { Page } from '@playwright/test'
import { starTimes, starTimeWords } from '@ld/one-lap-core'
import { expect, test } from '@playwright/test'
import { driveLap, openApp, TODAY, world, writtenLap } from './driver'

const FIRST = 'village-1'
/** Round, and too slowly for a star. */
const plodding = writtenLap(FIRST, 'firstGo')
const ordinary = writtenLap(FIRST, 'ordinary')
const quick = writtenLap(FIRST)

const tile = (page: Page, name: string) => page.getByRole('listitem').filter({ hasText: name })
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

test('nobody drives an empty road: there is a grey car to beat, and stars for it', async ({ page }) => {
  await openApp(page, { isAlone: true })
  const [one, two] = starTimes(writtenLap(TODAY).steps)
  await expect(page.getByText(`One star at ${starTimeWords(one)}`)).toBeVisible()
  await page.getByRole('button', { name: 'Drive' }).click()
  await expect(page.getByText('Beat the grey car for one star.')).toBeVisible()
  await expect(page.getByText(starTimeWords(two))).toBeVisible()

  await driveLap(page, writtenLap(TODAY))
  await expect(page.getByRole('img', { name: '3 of 3 stars' })).toBeVisible()
  await expect(page.getByText('That’s all three stars.')).toBeVisible()
  await page.goto('/')
  await expect(page.getByRole('img', { name: '3 of 3 stars' })).toBeVisible()
})

test('one star opens the next track, and going on is one tap', async ({ page }) => {
  await openApp(page, { isAlone: true })
  await page.getByRole('link', { name: 'Levels' }).click()
  await expect(page.getByRole('heading', { name: 'Village Cup' })).toBeVisible()
  await expect(tile(page, '2. The Green')).toContainText('Locked')
  await expect(page.getByText('Opens with 18 stars from the Village Cup. You have 0.')).toBeVisible()
  await button(page, 'Drive Church Lane').click()
  await expect(page.getByText('Village Cup 1, lap 1')).toBeVisible()

  await driveLap(page, plodding)
  await expect(page.getByRole('img', { name: '0 of 3 stars' })).toBeVisible()
  await expect(page.getByText(/off your first star\.$/)).toBeVisible()
  await expect(page.getByText('One star here opens The Green.')).toBeVisible()
  await expect(button(page, 'Next track')).toBeHidden()

  await driveLap(page, ordinary)
  await expect(page.getByText(/^That’s one star\. [\d.]+ off the second\.$/)).toBeVisible()
  await button(page, 'Next track').click()
  await expect(page.getByRole('heading', { name: 'The Green' })).toBeVisible()
  await expect(page.getByText('Village Cup 2, lap 1')).toBeVisible()

  await page.getByRole('button', { name: 'Pause' }).click()
  await expect(page.getByRole('heading', { name: 'Levels' })).toBeVisible()
  await expect(tile(page, '1. Church Lane').getByRole('img', { name: '1 of 3 stars' })).toBeVisible()
  await expect(button(page, 'Drive The Green')).toBeVisible()
  await expect.poll(async () => (await world(page))?.laps.map(lap => [lap.track, lap.steps])).toEqual([[FIRST, ordinary.steps]])
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByRole('heading', { name: 'Harbour Hairpins' })).toBeVisible()
})

test('eighteen stars open the next cup, and the list opens where you have got to', async ({ page }) => {
  await openApp(page, { path: '/settings' })
  await page.getByRole('button', { name: 'Open the next cup' }).click()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('link', { name: 'Levels' }).click()
  await expect(page.getByText('18 of 30 stars')).toBeVisible()
  await expect(tile(page, '1. Slipway').getByRole('link')).toBeVisible()
  await expect(button(page, 'Drive Village Hall')).toBeVisible()
  await expect(tile(page, '7. Village Hall')).toBeInViewport({ ratio: 1 })
  await expect(page.getByText('Opens with 18 stars from the Harbour Cup. You have 0.')).toBeVisible()
})

test('mates who have been round are on the list and on the road, and you can choose whose ghost to race', async ({ page }) => {
  await openApp(page, { path: '/levels' })
  await expect(tile(page, '1. Church Lane')).toContainText('Leah, Marcus, Priya and 2 others have driven it')
  await tile(page, '1. Church Lane').getByRole('link').click()
  await driveLap(page, quick)
  await expect(page.getByRole('listitem').filter({ hasText: 'Leah' })).toBeVisible()
  await button(page, 'Choose a ghost to race').click()
  await page.getByRole('dialog', { name: 'Whose ghost?' }).getByRole('button', { name: /Dad \d/ }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await button(page, 'Choose a ghost to race').click()
  await expect(page.getByRole('button', { name: /Dad \d/ })).toHaveAttribute('aria-pressed', 'true')
})

test('with no signal a star still opens the next track, which is already on the phone', async ({ page, context }) => {
  await openApp(page, { isAlone: true, path: `/drive/${FIRST}` })
  await expect(page.getByText('Press a side to go')).toBeVisible()
  await page.waitForTimeout(500)
  await context.setOffline(true)
  await driveLap(page, quick)
  await expect(page.getByText('No signal. It’s kept on your phone, and goes when there is some.')).toBeVisible()
  await button(page, 'Next track').click()
  await expect(page.getByRole('heading', { name: 'The Green' })).toBeVisible()
  await driveLap(page, writtenLap('village-2'))
  expect((await world(page))?.laps ?? []).toEqual([])

  await context.setOffline(false)
  await expect.poll(async () => (await world(page))?.laps.map(lap => lap.track), { timeout: 15_000 }).toEqual([FIRST, 'village-2'])
})

test('a level that is not open, opened by its address, goes to the list', async ({ page }) => {
  await openApp(page, { path: '/drive/hill-4' })
  await expect(page).toHaveURL(/\/levels$/)
  await expect(page.getByRole('heading', { name: 'Village Cup' })).toBeVisible()
})
