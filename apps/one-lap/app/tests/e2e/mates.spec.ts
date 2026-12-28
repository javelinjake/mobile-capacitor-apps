import { lapWords } from '@ld/one-lap-core'
import { expect, test } from '@playwright/test'
import { driveLap, openApp, TODAY, world, writtenLap } from './driver'

test('starting a group asks for a name once, and gives you a link to send', async ({ page }) => {
  await openApp(page, { isAlone: true })
  await page.getByRole('link', { name: 'Race your mates' }).click()
  await page.getByLabel('What’s it called?').fill('Five-a-side')
  await expect(page.getByRole('button', { name: 'Send the link' })).toBeDisabled()
  await page.getByLabel('What do your mates call you?').fill('Ada')
  await page.getByRole('button', { name: 'Send the link' }).click()

  await expect(page.getByRole('button', { name: /^Five-a-side/ })).toBeVisible()
  await expect(page.getByLabel('What do your mates call you?')).toBeHidden()
  expect(await world(page)).toMatchObject({ me: { name: 'Ada' }, crews: [{ name: 'Five-a-side' }] })
})

test('a link to a group says which one, and joining puts its people in your table', async ({ page }) => {
  await openApp(page, { isAlone: true, path: '/join/work-K7MQ2P' })
  await expect(page.getByRole('heading', { name: 'Work lot' })).toBeVisible()
  await expect(page.getByText(/^19 people already/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Join' })).toBeDisabled()
  await page.getByLabel('What do your mates call you?').fill('Ada')
  await page.getByRole('button', { name: 'Join' }).click()
  await expect(page).toHaveURL(/\/$/)
  await page.getByRole('link', { name: 'Today’s table' }).click()
  await expect(page.getByRole('heading', { name: 'Work lot' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Bartholomew/ })).toBeVisible()
})

test('a full group and a wrong code say so', async ({ page }) => {
  await openApp(page, { path: '/join/full-20FULL' })
  await expect(page.getByText(/^It’s full/)).toBeVisible()
  await page.goto('/join/nobody-here')
  await expect(page.getByRole('alert')).toContainText('That code doesn’t open a group.')
})

test('leaving a group asks first, and its table goes', async ({ page }) => {
  await openApp(page, { path: '/groups' })
  await page.getByRole('button', { name: /^The Paddock/ }).click()
  await expect(page.getByText('paddock-HAIR44')).toBeVisible()
  await page.getByRole('button', { name: 'Leave this group' }).click()
  await expect(page.getByRole('heading', { name: 'Leave The Paddock?' })).toBeVisible()
  await page.getByRole('button', { name: 'Leave', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Yours' })).toBeHidden()
  expect((await world(page))!.crews).toEqual([])
})

test('tapping a name races that ghost', async ({ page }) => {
  await openApp(page, { path: '/table' })
  await page.getByRole('button', { name: /Dad \d/ }).click()
  await expect(page.getByRole('button', { name: /Dad \d/ })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Race Dad’s ghost' }).click()
  await expect(page).toHaveURL(new RegExp(`/drive/${TODAY}`))
})

test('the week adds up, and says who won the last one', async ({ page }) => {
  await openApp(page, { path: '/week' })
  await expect(page.getByText(/^Seven people, so first place gets seven points/)).toBeVisible()
  const rows = page.getByRole('row')
  await expect(rows).toHaveCount(8)
  for (const row of (await rows.all()).slice(1)) {
    const cells = await row.getByRole('cell').allTextContents()
    const points = cells.slice(1, 4).map(cell => (cell === '–' ? 0 : Number(cell)))
    expect(points.reduce((sum, one) => sum + one)).toBe(Number(cells.at(-1)))
  }
  await expect(page.getByText(/has the gold wing until Sunday\.$/)).toBeVisible()
})

test('the picture of a lap has your name on it, and the link is copied where there is no share sheet', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium lets a test read what was copied')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined }))
  const quick = writtenLap(TODAY)
  await openApp(page, { path: `/drive/${TODAY}` })
  await driveLap(page, quick)
  await page.getByRole('button', { name: 'Send it to the group' }).click()
  await expect(page.getByRole('img', { name: `Harbour Hairpins. ${lapWords(quick.steps)}, Jo, 1st of 5.` })).toBeVisible()
  await page.getByRole('button', { name: 'Send', exact: true }).click()
  await expect(page.getByText('Link copied. Paste it in the chat.')).toBeVisible()
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(copied).toMatch(new RegExp(`^${lapWords(quick.steps)} on Harbour Hairpins\\. Beat that\\. You’ve got five hours\\. http://localhost:\\d+/lap/\\w+$`))
})

test('a link to a lap from a day that has closed offers today’s track', async ({ page }) => {
  await openApp(page, { isAlone: true, path: '/lap/kofi-yesterday' })
  await expect(page.getByText(/^That track has closed/)).toBeVisible()
  await page.getByRole('link', { name: 'Drive today’s track' }).click()
  await expect(page.getByRole('heading', { name: 'Harbour Hairpins' })).toBeVisible()
})
