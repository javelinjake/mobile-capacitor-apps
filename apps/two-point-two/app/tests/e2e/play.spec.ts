import { expect, test } from '@playwright/test'
import { changeSave, openGame, playStop, readSave } from './player'

// The loop that has to work: a stop with three fingers, a time to the thousandth, and another go straight after.
test('a practice stop can be played, timed and played again @smoke', async ({ page }) => {
  await openGame(page)
  await page.getByRole('button', { name: 'Practice' }).click()
  await playStop(page)
  await expect(page.getByRole('heading', { name: 'Practice' })).toBeVisible()
  await expect(page.getByText('That’s one to beat')).toBeVisible()

  const { best, bestParts, recent } = (await readSave(page)).times.three
  expect(best).toBeGreaterThan(1200)
  expect(Object.values(bestParts!).reduce((sum, part) => sum + part, 0)).toBe(best)
  expect(recent).toEqual([best])

  await page.getByRole('button', { name: 'Again' }).click()
  await playStop(page)
  await expect(page.getByRole('heading', { name: 'Practice' })).toBeVisible()
  expect((await readSave(page)).times.three.goes).toBe(2)
})

test('somebody new is shown the five jobs, and has a slow one first', async ({ page }) => {
  await openGame(page, { hasLearned: false })
  await page.getByRole('button', { name: 'Box, box' }).click()
  await expect(page.getByRole('heading', { name: 'Three fingers, five jobs' })).toBeVisible()
  await page.getByRole('button', { name: 'Try it slowly' }).click()
  await playStop(page)
  await expect(page.getByRole('heading', { name: 'That’s all five' })).toBeVisible()
  // The slow one is nobody's best, and today's go is still there to be had.
  expect(await readSave(page)).toMatchObject({ hasLearned: true, dailies: {}, times: { three: { goes: 0 } } })
  await page.getByRole('button', { name: 'Today’s stop' }).click()
  await expect(page).toHaveURL(/\/daily\/2026-12-24$/)
})

test('somebody who knows it already goes where they were going', async ({ page }) => {
  await openGame(page, { hasLearned: false })
  await page.getByRole('button', { name: 'Practice' }).click()
  await page.getByRole('button', { name: 'I’ve got it already' }).click()
  await expect(page).toHaveURL(/\/practice$/)
})

test('a jack dropped before the green is a lost wheel, and the drop can be practised by itself', async ({ page }) => {
  await openGame(page)
  await page.getByRole('button', { name: 'Practice' }).click()
  await playStop(page, { isEarly: true })
  await expect(page.getByRole('heading', { name: 'That’s your wheel' })).toBeVisible()
  await expect(page.getByRole('heading', { name: /^You dropped the jack \d\.\d\d early$/ })).toBeVisible()
  expect((await readSave(page)).times.three).toMatchObject({ recent: [null], lost: 1 })

  await page.getByRole('button', { name: 'Practise the drop' }).click()
  await playStop(page)
  await expect(page.getByRole('heading', { name: 'After the green' })).toBeVisible()
  expect((await readSave(page)).times.three.goes).toBe(1)
})

test('one finger at a time works the whole stop by taps, and has its own times', async ({ page }) => {
  await openGame(page)
  const { settings } = await readSave(page)
  await changeSave(page, { settings: { ...settings, oneFinger: true, leftHanded: true, bigTargets: true } })
  await page.getByRole('button', { name: 'Practice' }).click()
  const [jack, gun] = [page.getByRole('button', { name: 'Jack' }), page.getByRole('button', { name: 'Gun' })]
  expect((await gun.boundingBox())!.x).toBeLessThan((await jack.boundingBox())!.x)
  await playStop(page, { isTapping: true })
  await expect(page.getByRole('heading', { name: 'Practice' })).toBeVisible()
  expect((await readSave(page)).times).toMatchObject({ one: { goes: 1 }, three: { goes: 0 } })
})

test('a pad pressed before the car has stopped is half a second', async ({ page }) => {
  await openGame(page)
  await page.getByRole('button', { name: 'Practice' }).click()
  await page.keyboard.down('KeyA')
  await expect(page.getByText('Too soon. Half a second.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Jack' })).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.up('KeyA')
  await expect(page.getByRole('button', { name: 'Jack' })).toHaveAttribute('aria-pressed', 'false')
})

// The rest of these tests make up their fingers. This one asks the browser for two real ones at once.
test('two real fingers can hold the jack and the gun together', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium can be sent more than one touch')
  await openGame(page)
  await page.getByRole('button', { name: 'Practice' }).click()
  const [jack, gun] = [page.getByRole('button', { name: 'Jack' }), page.getByRole('button', { name: 'Gun' })]
  const middleOf = async (pad: typeof jack, id: number) => {
    const { x, y, width, height } = (await pad.boundingBox())!
    return { id, x: x + width / 2, y: y + height / 2 }
  }
  const [one, two] = [await middleOf(jack, 1), await middleOf(gun, 2)]
  const hand = await page.context().newCDPSession(page)
  await expect(page.getByText('Hold the jack')).toBeVisible()
  await hand.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [one] })
  await hand.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [one, two] })
  await expect(jack).toHaveAttribute('aria-pressed', 'true')
  await expect(gun).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Loose. Let go of the gun.')).toBeVisible()
  await hand.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [two] })
  await expect(gun).toHaveAttribute('aria-pressed', 'false')
  await expect(jack).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Old tyre off')).toBeVisible()
})
