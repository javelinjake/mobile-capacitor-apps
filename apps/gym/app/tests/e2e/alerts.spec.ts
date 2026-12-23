import { fakePhone } from './fake-phone'
import { expect, test } from './gym-test'

test('asked in the first rest, then the alert follows the rest', async ({ page }) => {
  const phone = await fakePhone(page)
  await page.goto('/exercises')
  await page.getByRole('button', { name: 'Barbell Bench press', exact: true }).click()
  await page.getByRole('textbox', { name: 'Total load (kg)' }).fill('40')
  expect((await phone.state()).asked).toBe(0)
  await page.getByRole('button', { name: 'Log set 1' }).click()

  await page.getByRole('button', { name: 'Alert me' }).click()
  await expect(page.getByRole('button', { name: 'Alert me' })).toHaveCount(0)
  await expect.poll(phone.waiting).toMatchObject([{ title: 'Rest is over', body: 'Set 2 of Bench press is next.' }])
  expect((await phone.state()).asked).toBe(1)
  const before = Date.parse((await phone.waiting())[0]!.schedule.at)
  await page.getByRole('button', { name: '+ 15 s' }).click()
  await expect.poll(async () => Date.parse((await phone.waiting())[0]!.schedule.at) - before).toBe(15_000)

  await page.getByRole('button', { name: 'Next set' }).click()
  await expect.poll(phone.waiting).toEqual([])
})

test('reminders are set from Settings, and a blocked phone says so', async ({ page }) => {
  const phone = await fakePhone(page)
  await page.goto('/settings')
  await page.getByRole('switch', { name: 'Training reminders' }).click()
  const days = page.getByRole('group', { name: 'Remind me on' })
  await expect(days.getByRole('button', { pressed: true })).toHaveText(['Mon', 'Wed', 'Fri'])
  await expect.poll(async () => (await phone.waiting()).length).toBeGreaterThanOrEqual(11)
  await page.getByRole('switch', { name: 'Training reminders' }).click()
  await expect.poll(phone.waiting).toEqual([])

  const blocked = await page.context().newPage()
  await blocked.goto('/settings')
  await blocked.evaluate(() => localStorage.clear())
  await fakePhone(blocked, { allow: false })
  await blocked.reload()
  await blocked.getByRole('switch', { name: 'Rest and timer alerts' }).click()
  await expect(blocked.getByText(/^Your phone is blocking alerts from Gym/)).toBeVisible()
})

test('a new reminder time is kept without leaving the field', async ({ page }) => {
  const phone = await fakePhone(page)
  await page.goto('/settings')
  await page.getByRole('switch', { name: 'Training reminders' }).click()
  const hours = async () => [...new Set((await phone.waiting()).map(n => new Date(n.schedule.at).getHours()))]
  await page.getByLabel('Time', { exact: true }).fill('07:10')
  await expect.poll(hours).toEqual([7])
  await page.reload()
  await expect(page.getByLabel('Time', { exact: true })).toHaveValue('07:10')
})

test('alerts that came with a backup ask a phone that has not been asked', async ({ page }) => {
  const phone = await fakePhone(page)
  await page.goto('/settings')
  await page.getByRole('switch', { name: 'Rest and timer alerts' }).click()
  await expect.poll(async () => (await phone.state()).asked).toBe(1)
  // The same library on another phone.
  await page.evaluate(() => localStorage.removeItem('fake-phone'))
  await page.reload()
  await expect(page.getByText(/^This phone has not been asked/)).toBeVisible()

  await page.goto('/exercises')
  await page.getByRole('button', { name: 'Barbell Bench press', exact: true }).click()
  await page.getByRole('textbox', { name: 'Total load (kg)' }).fill('40')
  await page.getByRole('button', { name: 'Log set 1' }).click()
  await page.getByRole('button', { name: 'Alert me' }).click()
  await expect.poll(phone.waiting).toHaveLength(1)
  await page.goto('/settings')
  await expect(page.getByRole('switch', { name: 'Rest and timer alerts' })).toBeChecked()
  await expect(page.getByText(/^This phone has not been asked/)).toHaveCount(0)
})

test('a browser, which cannot alert, is not offered it', async ({ page }) => {
  await page.goto('/settings')
  await expect(page.getByRole('switch', { name: 'Keep the screen on' })).toBeVisible()
  await expect(page.getByRole('switch', { name: 'Training reminders' })).toHaveCount(0)
})
