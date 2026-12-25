import { expect, test } from '@playwright/test'
import { CHRISTMAS_EVE, openGame, playStop, readSave } from './player'

const BOXING_DAY = new Date(2026, 11, 26, 9)

test('a stop that was missed says what it costs, and opens once it is paid for', async ({ page }) => {
  await openGame(page)
  await page.clock.setFixedTime(BOXING_DAY)
  await page.goto('/past')
  await page.getByRole('button', { name: /24 December.*Locked/ }).click()
  await page.getByRole('button', { name: '£1.99, once' }).click()
  await expect(page.getByText('Thank you. No ads, and four more cars.')).toBeVisible()

  await page.getByRole('button', { name: /24 December.*Have a go/ }).click()
  await page.getByRole('button', { name: 'Box, box' }).click()
  await playStop(page)
  await expect(page).toHaveURL(new RegExp(`/daily/${CHRISTMAS_EVE}/result$`))
  expect((await readSave(page)).unlocked).toBe(true)
})

test('the cars that come with it can be chosen', async ({ page }) => {
  await openGame(page, { unlocked: true })
  await page.getByRole('button', { name: 'Change car' }).click()
  await page.getByRole('button', { name: 'A hearse' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  expect((await readSave(page)).car).toBe('hearse')
})

test('forgetting times asks first, and keeps today’s go and what was paid for', async ({ page }) => {
  const dailies = { [CHRISTMAS_EVE]: { made: 1, hands: 'three' as const, parts: { jackUp: 214, nutOff: 431, swap: 702, nutOn: 618, jackDown: 222 } } }
  await openGame(page, { unlocked: true, dailies, times: { three: { recent: [2187], best: 2187, goes: 1, lost: 0 }, one: { recent: [], goes: 0, lost: 0 } } })
  await page.goto('/settings')
  await page.getByRole('button', { name: 'Forget my times' }).click()
  await page.getByRole('button', { name: 'Forget them' }).click()
  await expect(page.getByText('All gone. Clean sheet.')).toBeVisible()
  const save = await readSave(page)
  expect(save).toMatchObject({ unlocked: true, dailies, times: { three: { goes: 0, recent: [] } } })
  expect(save.times.three.best).toBeUndefined()
})

test('your times show what each go was under a finger', async ({ page }) => {
  await openGame(page, { times: { three: { recent: [3410, null, 2187], best: 2187, goes: 3, lost: 1 }, one: { recent: [], goes: 0, lost: 0 } } })
  await page.getByRole('button', { name: 'Your times' }).click()
  const chart = page.getByRole('slider')
  await expect(chart).toHaveAttribute('aria-valuetext', 'Go 3 of 3: 2.187')
  await chart.press('ArrowLeft')
  await expect(chart).toHaveAttribute('aria-valuetext', 'Go 2 of 3: Wheel fell off')
})
