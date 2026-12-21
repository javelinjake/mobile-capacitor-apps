import { expect, test } from '@playwright/test'
import { seenHowToPlay, signAll } from './helpers'

// The main journey in mock mode: first launch to a signed day, then a league, its invite link and the reveal.

test('a new player plays today\'s five without signing up', { tag: '@smoke' }, async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Undisclosed' })).toBeVisible()
  await page.getByRole('link', { name: 'Play today\'s five' }).click()

  // A first game opens on how to play. Nothing has been asked of the server yet: no game is started and no clock
  // runs behind the cards, however long they are read.
  const started = () => page.evaluate(() => Object.entries(sessionStorage).filter(([key]) => key.startsWith('uf-mock-world')).some(([, world]) => Object.keys(JSON.parse(world).plays).length > 0))
  await expect(page.getByRole('heading', { name: '5 questions a day' })).toBeVisible()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('heading', { name: 'Rare is cheap' })).toBeVisible()
  await expect(page.getByRole('list', { name: 'What an answer costs' }).getByRole('listitem')).toHaveCount(6)
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByText(/is a panic buy: £50m/)).toBeVisible()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('heading', { name: 'Lowest spend wins' })).toBeVisible()
  expect(await started()).toBe(false)
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.getByText('Question 1 of 5')).toBeVisible()
  expect(await started()).toBe(true)
  // Only once: coming back to the game goes straight to the question.
  await page.goto('/play')
  await expect(page.getByText('Question 1 of 5')).toBeVisible()

  const box = page.getByRole('combobox', { name: 'Your answer' })
  await box.fill('Sh')
  await expect(page.getByRole('option')).toHaveCount(0)
  await box.fill('She')
  await expect(page.getByRole('option')).toHaveCount(4)
  await box.fill('')

  await signAll(page)
  await page.getByRole('link', { name: 'See your window' }).click()
  await expect(page.getByText('Total spend')).toBeVisible()
  await expect(page.getByRole('list', { name: 'Your signings' }).getByRole('listitem')).toHaveCount(5)

  // Every valid answer to a question, once the five are done, with yours marked.
  await page.getByRole('button', { name: /^Question 1: .*See every answer/ }).click()
  const sheet = page.getByRole('dialog')
  await expect(sheet.getByText(/valid answers?/)).toBeVisible()
  await expect(sheet.getByRole('listitem').first()).toBeVisible()
})

test('a league: name, invite link, computer mates and the reveal', async ({ page }) => {
  await seenHowToPlay(page)
  await page.goto('/play')
  await signAll(page)

  await page.goto('/leagues/new')
  await page.getByRole('textbox', { name: 'Display name' }).fill('Jake')
  await page.getByRole('button', { name: 'That\'s me' }).click()
  await page.getByRole('textbox', { name: 'League name' }).fill('The Lads')
  await page.getByRole('button', { name: 'Start the league' }).click()
  await expect(page.getByRole('textbox', { name: 'Invite link' })).toHaveValue(/\/join\/the-lads-/)
  await page.getByRole('button', { name: 'Got it' }).click()

  await page.goto('/settings')
  await page.getByText('Add computer mates').click()
  await page.getByText('Mates play now').click()

  await page.goto('/leagues')
  await page.getByRole('link', { name: /The Lads/ }).click()
  await expect(page.getByRole('list', { name: /The Lads today/ }).getByRole('listitem')).toHaveCount(4)

  await page.getByRole('link', { name: 'Today\'s answers' }).click()
  await expect(page.getByRole('table')).toBeVisible()
  await expect(page.getByText(/Story 1 of/)).toBeVisible()
  await expect(page.getByRole('button', { name: /^Show Story 2 of/ })).toBeVisible()
  // The stories are a strip above the answers, not the screen: at most a quarter of its height.
  const strip = (await page.getByRole('region', { name: 'Today\'s stories' }).boundingBox())!
  expect(strip.height / page.viewportSize()!.height).toBeLessThanOrEqual(0.25)
  // It edges sideways to show it can be swiped the first time ever, and that is remembered on the phone.
  await expect.poll(() => page.evaluate(() => localStorage.getItem('uf-story-hint'))).toBe('seen')
  await expect(page.getByRole('button', { name: 'Share who\'s played' })).toBeVisible()

  // Reacting puts a badge on the cell and moves nothing: every cell keeps its place in the grid.
  const settled = () => page.waitForFunction(() => document.getAnimations().filter(a => a.effect?.getTiming().iterations !== Infinity).every(a => a.playState === 'finished'))
  const layout = () => page.getByRole('table').evaluate((table) => {
    const origin = table.getBoundingClientRect()
    return [...table.querySelectorAll('td > div')].map((cell) => {
      const box = cell.getBoundingClientRect()
      return [Math.round(box.left - origin.left), Math.round(box.top - origin.top), Math.round(box.width), Math.round(box.height)]
    })
  })
  await settled()
  const before = await layout()
  await page.getByRole('button', { name: /^Your answer to question 1/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: '🔥' }).click()
  await expect(page.getByRole('button', { name: /^Your answer to question 1.*reactions 🔥 1/ })).toBeVisible()
  await settled()
  expect(await layout()).toEqual(before)

  // Every valid answer from the grid's question labels.
  // A long list opens on the twelve to know; the rest are a tap or a search away.
  await page.getByRole('button', { name: 'Q1' }).click()
  const answers = page.getByRole('dialog')
  await expect(answers.getByText(/valid answers?/)).toBeVisible()
  await expect(answers.getByRole('listitem')).toHaveCount(12)
  await answers.getByRole('button', { name: /^Show all \d+ answers$/ }).click()
  expect(await answers.getByRole('listitem').count()).toBeGreaterThan(12)
  await page.keyboard.press('Escape')

  // The grid's corner heads the question labels.
  await expect(page.getByRole('columnheader', { name: 'Qs' })).toBeVisible()

  // A player's row on today's table opens their five.
  await page.goto('/leagues')
  await page.getByRole('link', { name: /The Lads/ }).click()
  const rows = page.getByRole('list', { name: /The Lads today/ })
  await rows.getByRole('button', { name: /See their answers/ }).first().click()
  await expect(page.getByRole('dialog').getByRole('list', { name: /signings today/ }).getByRole('listitem')).toHaveCount(5)
  await page.keyboard.press('Escape')

  // Day to week and back: every row belongs to the view on screen.
  await page.getByRole('radio', { name: 'Week' }).click()
  await expect(page.getByRole('list', { name: /The Lads this week/ }).getByRole('listitem')).toHaveCount(4)

  // Members have their own page; removing one asks first.
  await page.getByRole('button', { name: 'League settings' }).click()
  await page.getByRole('button', { name: 'Manage members' }).click()
  await expect(page.getByRole('region', { name: /Members of The Lads/ }).getByRole('listitem')).toHaveCount(4)
  await page.getByRole('button', { name: /^Remove / }).first().click()
  await page.getByRole('dialog').getByRole('button', { name: 'Remove' }).click()
  await expect(page.getByRole('region', { name: /Members of The Lads/ }).getByRole('listitem')).toHaveCount(3)

  // In two leagues, "See what your mates signed" asks which one, and the reveal can flip between them.
  await page.goto('/leagues/new')
  await page.getByRole('textbox', { name: 'League name' }).fill('Work')
  await page.getByRole('button', { name: 'Start the league' }).click()
  await page.getByRole('button', { name: 'Got it' }).click()
  await page.goto('/today')
  await page.getByRole('button', { name: 'See what your mates signed' }).click()
  // Each league is a button with who has played under its name, and every one is on screen: the sheet is the
  // page's, not a strip of the block its button sits in.
  const which = page.getByRole('dialog', { name: 'Which league?' })
  for (const name of ['The Lads', 'Work']) {
    const choice = which.getByRole('button', { name: new RegExp(`^${name}\\s*\\d of \\d played$`) })
    await expect(choice).toBeInViewport({ ratio: 1 })
    expect((await choice.boundingBox())!.height).toBeGreaterThanOrEqual(56)
  }
  await which.getByRole('button', { name: /^Work/ }).click()
  await expect(page).toHaveURL(/\/leagues\/[^/]+\/reveal$/)
  await expect(page.getByRole('radio', { name: 'Work' })).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('radio', { name: 'The Lads' }).click()
  await expect(page.getByRole('radio', { name: 'The Lads' })).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByRole('table')).toBeVisible()
})

test('how to play can be skipped, and read again from Settings', async ({ page }) => {
  await page.goto('/play')
  await expect(page.getByRole('heading', { name: '5 questions a day' })).toBeVisible()
  await page.getByRole('button', { name: 'Skip' }).click()
  await expect(page.getByText('Question 1 of 5')).toBeVisible()

  await page.goto('/settings')
  await page.getByText('How to play').click()
  await expect(page.getByRole('heading', { name: '5 questions a day' })).toBeVisible()
  for (let card = 0; card < 3; card++)
    await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Got it' }).click()
  await expect(page).toHaveURL(/\/settings$/)
})
