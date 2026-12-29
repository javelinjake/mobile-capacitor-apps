import { expect, test } from '@playwright/test'
import { doubleTap, getTwoTheSame, makeSomethingWanted, openGame, openStall, readSave, readyCustomer, SUNDAY } from './player'

// Plenty of people tap everything twice. The second tap must never do what they have not been shown yet.

test('a double tap asks a price once, and only opens the sheet once', async ({ page }) => {
  await openStall(page)
  await makeSomethingWanted(page)
  await doubleTap(page, readyCustomer(page))
  const sheet = page.getByRole('dialog', { name: /^Selling to/ })
  await expect(sheet).toBeVisible()

  // A little more than they'd go to, which only the test may know, so it's turned down and they stay.
  const them = async () => {
    const { today, facing } = await readSave(page)
    return (today as unknown as { here: { top: number, asked: number[] }[] }).here[facing!.place]!
  }
  const slider = sheet.getByRole('slider', { name: 'Your price' })
  const [least, step] = [Number(await slider.getAttribute('min')), Number(await slider.getAttribute('step'))]
  await slider.fill(String(least + Math.ceil(((await them()).top * 1.15 - least) / step) * step))
  await doubleTap(page, sheet.getByRole('button', { name: /^Ask for/ }))
  await expect.poll(async () => (await them()).asked).toHaveLength(1)
})

test('scrapping something with a double tap doesn’t pack up the one Sunday there is', async ({ page }) => {
  await openGame(page, { hasMade: true })
  await page.getByRole('button', { name: 'Sundays' }).click()
  await page.getByRole('button', { name: 'Open the stall' }).click()
  const [cheap] = await getTwoTheSame(page)
  await page.getByRole('group', { name: 'Your stall' }).getByRole('button').nth(cheap).click()
  await doubleTap(page, page.getByRole('button', { name: /^Scrap it/ }))
  await expect(page.getByText(/^The scrap man gave you/)).toBeVisible()
  await expect(page.getByRole('dialog')).toBeHidden()
  expect((await readSave(page)).fairs[SUNDAY]!.isPackedUp).toBe(false)
})

test('packing up with a double tap still shows how the day went, and a job is paid for once', async ({ page }) => {
  await openStall(page, { pot: 200 })
  await page.getByRole('button', { name: /^Pack up/ }).click()
  await doubleTap(page, page.getByRole('dialog').getByRole('button', { name: 'Pack up' }))
  await expect(page.getByRole('heading', { name: 'Day 1, packed up' })).toBeVisible()
  await doubleTap(page, page.getByRole('button', { name: 'Sweep up, £20' }))
  await expect(page.getByText('1 of 12 jobs done', { exact: true })).toBeVisible()
  expect(await readSave(page)).toMatchObject({ jobsDone: 1, pot: 180 })
})
