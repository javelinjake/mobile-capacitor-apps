import { expect, test } from '@playwright/test'
import { driveLap, openApp, TODAY, world, writtenLap } from './driver'

test('buying the season opens every track it has had so far', async ({ page }) => {
  await openApp(page, { path: '/past' })
  await expect(page.getByText(/^90 tracks, 1 December to 28 February/)).toBeVisible()
  await page.getByRole('link', { name: /^Chalk Pit/ }).click()
  await expect(page.getByRole('heading', { name: 'Winter season' })).toBeVisible()
  await page.getByRole('button', { name: 'Buy the season, £3.99' }).click()
  await expect(page.getByText('It’s yours. Every track’s open.')).toBeVisible()

  await page.getByRole('link', { name: 'See the tracks' }).click()
  await page.getByRole('link', { name: /^Chalk Pit/ }).click()
  await expect(page.getByRole('heading', { name: 'Chalk Pit' })).toBeVisible()
  const day = new URL(page.url()).pathname.split('/').at(-1)!
  await driveLap(page, writtenLap(day))
  await expect(page.getByRole('button', { name: 'Past tracks' })).toBeVisible()
  await expect.poll(async () => (await world(page))?.laps).toMatchObject([{ track: day, isAfter: true }])
})

test('a season can be restored, and an empty shop account says there is nothing', async ({ page }) => {
  await openApp(page, { path: '/season' })
  await page.getByRole('button', { name: 'Restore a purchase' }).click()
  await expect(page.getByText('There’s nothing to restore on this shop account.')).toBeVisible()
  await page.evaluate(() => sessionStorage.setItem('one-lap-mock-bought', '["winter-2026"]'))
  await page.getByRole('button', { name: 'Restore a purchase' }).click()
  await expect(page.getByRole('link', { name: 'See the tracks' })).toBeVisible()
})

test('a past track opened by its address still needs the season', async ({ page }) => {
  await openApp(page, { path: '/drive/2026-12-20' })
  await expect(page.getByRole('alert')).toContainText('That track comes with the season.')
  await page.getByRole('button', { name: 'See the season' }).click()
  await expect(page).toHaveURL(/\/season/)
})

test('a free colour goes on the car, and a locked one leads to the season', async ({ page }) => {
  await openApp(page, { path: '/garage' })
  await page.getByRole('button', { name: 'Racing green' }).click()
  await expect(page.getByRole('heading', { name: 'Racing green' })).toBeVisible()
  await expect.poll(async () => (await world(page))?.me.colour).toBe('racing-green')
  await page.getByRole('button', { name: 'Grape, comes with a season' }).click()
  await expect(page).toHaveURL(/\/season/)
})

test('corner times add up to the gap between you and a mate', async ({ page }) => {
  await openApp(page, { path: `/drive/${TODAY}` })
  await driveLap(page, writtenLap(TODAY))
  await page.getByRole('button', { name: 'Full table' }).click()
  await expect(page.getByRole('link', { name: 'Corner by corner' })).toBeHidden()

  await page.goto('/season')
  await page.getByRole('button', { name: /^Buy the season/ }).click()
  await expect(page.getByText('It’s yours. Every track’s open.')).toBeVisible()
  await page.goto('/table')
  await page.getByRole('link', { name: 'Corner by corner' }).click()
  await expect(page.getByRole('heading', { name: 'You and Leah' })).toBeVisible()
  const between = (await page.getByRole('row').all()).slice(1)
  let total = 0
  for (const row of between) {
    const [amount, way] = ((await row.getByRole('cell').last().textContent()) ?? '').split(' ')
    total += way === 'up' ? -Number(amount) : way === 'down' ? Number(amount) : 0
  }
  await page.goto('/')
  const ahead = Number((await page.getByText(/^1st of 5, [\d.]+ ahead$/).textContent())!.match(/([\d.]+) ahead/)![1])
  expect(Math.abs(-total - ahead)).toBeLessThan(0.01 * between.length)
})

test('the slower car has its own table, and choices are still there after a reload', async ({ page }) => {
  await openApp(page, { path: '/settings' })
  await page.getByRole('switch', { name: 'Slower car' }).check()
  await page.getByRole('switch', { name: 'Stripes on kerbs' }).check()
  await page.getByRole('radio', { name: 'Slide' }).click()
  await page.reload()
  await expect(page.getByRole('switch', { name: 'Slower car' })).toBeChecked()
  await expect(page.getByRole('radio', { name: 'Slide' })).toBeChecked()
  await expect(page.locator('html')).toHaveAttribute('data-kerbs', 'clear')

  await page.goto('/table')
  await expect(page.getByText('The slower car’s own table.')).toBeVisible()
  await expect(page.getByRole('button', { name: /Leah/ })).toBeHidden()
  await page.goto(`/drive/${TODAY}`)
  await expect(page.getByText('Put a thumb down to go')).toBeVisible()
})

test('deleting your account asks first, and starts again with nothing', async ({ page }) => {
  await openApp(page, { path: `/drive/${TODAY}` })
  await driveLap(page, writtenLap(TODAY))
  await expect.poll(async () => (await world(page))?.laps.length).toBe(1)
  await page.goto('/privacy')
  await page.getByRole('button', { name: 'Delete my account' }).click()
  await page.getByRole('button', { name: 'Delete it' }).click()
  await expect(page.getByRole('heading', { name: 'Harbour Hairpins' })).toBeVisible()
  await expect(page.getByText('No lap yet')).toBeVisible()
})
