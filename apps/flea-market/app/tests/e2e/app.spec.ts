import { expect, test } from '@playwright/test'
import { changeSave, getTwoTheSame, JUST_AFTER_MIDNIGHT, makeSomethingWanted, openGame, openStall, packUp, putTogether, readSave, readyCustomer, sellAtTheFirstOffer, SUNDAY } from './player'

const takings = (price: string) => `Takings ${price}`

// The whole of the game in one go: get things out, put two together, serve somebody, and the money goes in the tin.
test('two things put together sell for what somebody offers @smoke', async ({ page }) => {
  await openStall(page)
  await expect(page.getByText(takings('£0'), { exact: true })).toBeVisible()
  await makeSomethingWanted(page)
  const offer = await sellAtTheFirstOffer(page)
  await expect(page.getByText(takings(offer), { exact: true })).toBeVisible()
})

test('dragging does the same as tapping, onto a thing and onto a customer', async ({ page }) => {
  await openStall(page)
  await makeSomethingWanted(page, 'a drag')
  const { today } = await readSave(page)
  await getTwoTheSame(page)
  expect((await readSave(page)).today).not.toEqual(today)

  const wanted = (await readyCustomer(page).textContent())!.match(/wants (.*?)\./)![1]!
  const [thing, customer] = [page.getByRole('group', { name: 'Your stall' }).getByRole('button', { name: new RegExp(`^${wanted}`, 'i') }).first(), readyCustomer(page)]
  const [from, to] = [(await thing.boundingBox())!, (await customer.boundingBox())!]
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 })
  await page.mouse.up()
  await expect(page.getByRole('dialog', { name: /^Selling to/ })).toBeVisible()
})

test('a day is still there after the game is closed, even half way through a price', async ({ page }) => {
  await openStall(page)
  await makeSomethingWanted(page)
  await readyCustomer(page).click()
  await page.getByRole('button', { name: /^Ask for/ }).click()
  const { today, facing } = await readSave(page)
  expect(facing).not.toBeNull()

  await page.goto('/')
  await page.getByRole('button', { name: 'Back to the stall' }).click()
  await expect(page.getByRole('dialog', { name: /^Selling to/ })).toBeVisible()
  expect((await readSave(page)).today).toEqual(today)

  await page.getByRole('button', { name: 'Leave it for now' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(readyCustomer(page)).toBeVisible()
})

test('a day’s takings mend the hall, and tomorrow the stall is as it was left', async ({ page }) => {
  await openStall(page, { pot: 20 })
  await makeSomethingWanted(page)
  const offer = await sellAtTheFirstOffer(page)
  await packUp(page)
  await expect(page.getByRole('heading', { name: 'Day 1, packed up' })).toBeVisible()
  await expect(page.getByText(new RegExp(`^1 sale, .*${offer} for a`))).toBeVisible()
  await page.getByRole('button', { name: 'Sweep up, £20' }).click()
  await expect(page.getByText('1 of 12 jobs done', { exact: true })).toBeVisible()

  const { board } = await readSave(page)
  await page.getByRole('button', { name: 'Tomorrow' }).click()
  await expect(page.getByRole('heading', { name: 'Day 2' })).toBeVisible()
  // The four spaces that were full of boxes are clear.
  await expect(page.getByRole('group', { name: 'Your stall' }).getByRole('button')).toHaveCount(25)
  await expect(page.getByRole('group', { name: 'Your stall' }).getByRole('button', { name: /^(?!Empty)/ })).toHaveCount(board.filter(held => held !== null).length)
})

test('the last job opens the doors', async ({ page }) => {
  await openGame(page, { day: 34, pot: 1500, jobsDone: 11, unlocked: true, soldTo: { pat: 4 }, best: { 'sound-5': { price: 261, who: 'blythe' } } })
  await page.getByRole('button', { name: 'The hall' }).click()
  await page.getByRole('button', { name: 'Open the doors, £1,500' }).click()
  await expect(page.getByRole('heading', { name: 'The doors are open' })).toBeVisible()
  await expect(page.getByText('4 sales. Best was £261 from Lady Blythe, for a jukebox.')).toBeVisible()
  await page.getByRole('button', { name: 'Go and serve them' }).click()
  await expect(page.getByRole('group', { name: 'Your stall' })).toBeVisible()
})

test('a Sunday is one go, and it goes up on the table', async ({ page }) => {
  await openGame(page, { hasMade: true })
  await page.getByRole('button', { name: 'Sundays' }).click()
  await page.getByRole('button', { name: 'Join with a code' }).click()
  await page.getByLabel('The table’s code').fill('bargain')
  await page.getByLabel('Your first name').fill('Sam')
  await page.getByRole('button', { name: 'Join', exact: true }).click()
  const table = page.getByRole('region', { name: 'Harbour Lane' })
  await expect(table).toContainText('Still to play: Jo, you')
  await expect(table.getByRole('button', { name: /Leah/ })).toHaveCount(0)

  await page.getByRole('button', { name: 'Open the stall' }).click()
  await makeSomethingWanted(page)
  const offer = await sellAtTheFirstOffer(page)
  await packUp(page)
  await expect(page.getByRole('heading', { name: `You took ${offer}` })).toBeVisible()
  await expect(table.getByRole('listitem').filter({ hasText: 'You' })).toContainText(offer)
  await expect(page.getByRole('button', { name: /the stall$/ })).toBeHidden()

  await table.getByRole('button', { name: /Leah/ }).click()
  await expect(page.getByRole('dialog', { name: 'How Leah did it' }).getByRole('listitem').first()).toBeVisible()
  expect((await readSave(page)).fairs[SUNDAY]!.isPackedUp).toBe(true)
})

test('a Sunday that was still going at midnight can be finished the next day', async ({ page }) => {
  await openGame(page, { hasMade: true })
  await page.getByRole('button', { name: 'Sundays' }).click()
  await page.getByRole('button', { name: 'Open the stall' }).click()
  await getTwoTheSame(page)
  await page.clock.setFixedTime(JUST_AFTER_MIDNIGHT)
  await page.getByRole('button', { name: 'Pause' }).click()
  await expect(page.getByText('You’re still in the middle of it. Finish it today and it counts.')).toBeVisible()
  await page.getByRole('button', { name: 'Back to the stall' }).click()
  await packUp(page)
  await expect(page.getByRole('heading', { name: 'You took £0' })).toBeVisible()
  expect((await readSave(page)).fairs[SUNDAY]!.isPackedUp).toBe(true)
  await expect(page.getByRole('button', { name: /the stall$/ })).toBeHidden()
})

test('a link somebody sent goes straight to joining their table', async ({ page }) => {
  await openGame(page)
  await page.goto('/sundays?table=BARGAIN')
  const form = page.getByRole('dialog', { name: 'Join a table' })
  await expect(form.getByLabel('The table’s code')).toHaveValue('BARGAIN')
  await form.getByLabel('Your first name').fill('Sam')
  await form.getByRole('button', { name: 'Join', exact: true }).click()
  await expect(page.getByRole('region', { name: 'Harbour Lane' })).toBeVisible()
  await expect(form).toBeHidden()
})

test('buttons, names and somebody in no hurry, for anybody who wants them', async ({ page }) => {
  await openGame(page)
  await page.getByRole('button', { name: 'Settings' }).click()
  for (const name of ['Names on everything', 'Nobody leaves', 'Buttons, not a slider'])
    await page.getByRole('switch', { name }).click()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Open the stall' }).click()
  await expect(page.getByRole('list', { name: 'Customers' }).getByText('In no hurry')).toHaveCount(3)
  await putTogether(page, await getTwoTheSame(page))
  await makeSomethingWanted(page)
  await readyCustomer(page).click()
  const before = await page.getByRole('button', { name: /^Ask for/ }).textContent()
  await page.getByRole('button', { name: 'A pound more' }).click()
  await expect(page.getByRole('button', { name: /^Ask for/ })).not.toHaveText(before!)
})

test('starting again asks first, and keeps what was bought', async ({ page }) => {
  await openGame(page, { day: 9, pot: 80, jobsDone: 5, unlocked: true })
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('button', { name: /^Start again from day one/ }).click()
  await page.getByRole('dialog', { name: 'Start again from day one?' }).getByRole('button', { name: 'Start again' }).click()
  await expect(page.getByRole('heading', { name: 'Day 1' })).toBeVisible()
  expect(await readSave(page)).toMatchObject({ day: 1, pot: 0, jobsDone: 0, unlocked: true })
})

test('what has been found and who has been met are written down', async ({ page }) => {
  await openGame(page)
  await changeSave(page, { found: ['time-3'], soldTo: { pat: 1 }, soldOf: { 'time-3': 4 }, best: { 'time-3': { price: 37, who: 'blythe' } } })
  await page.getByRole('button', { name: 'Everything found' }).click()
  await page.getByRole('button', { name: 'Carriage clock, usually £20' }).click()
  await expect(page.getByText('Usually £20. You’ve sold four. The most anyone’s paid is £37, and it was Lady Blythe.')).toBeVisible()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Notebook' }).click()
  await expect(page.getByRole('heading', { name: 'Pat' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Not met yet' })).toHaveCount(11)
})
