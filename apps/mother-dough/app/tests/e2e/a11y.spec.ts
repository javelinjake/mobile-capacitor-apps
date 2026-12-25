import type { Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { changeSave, DAY, FRIENDS_LINK, HOUR, letHimDouble, noQuestions, open, readSave, skipTime, takeHimHome } from './player'

const SCREENS = [
  ['/', 'Gerald'],
  ['/feed', 'Feeding time'],
  ['/bake', 'Baked so far'],
  ['/split', 'Give half away'],
  ['/family', 'The family'],
  ['/family/pieces?from=priyas', 'From Priya’s'],
  ['/jars', 'Jars and cloths'],
  ['/jars/buy', 'Dress the jar'],
  ['/settings', 'Settings'],
  ['/settings/town', 'Where’s Gerald?'],
  ['/settings/name', 'Change his name'],
  ['/privacy', 'What we keep'],
] as const

/** What a machine can catch: names, roles, labels and contrast. Somebody still has to use it with a screen reader. */
async function expectNoProblems(page: Page, where: string) {
  // Something half faded in has half its contrast, so whatever is moving is let finish first.
  await page.evaluate(() => Promise.all(document.getAnimations().filter(({ effect }) => effect?.getTiming().iterations === 1).map(({ finished }) => finished.catch(() => undefined))))
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  const problems = violations.map(({ id, nodes }) => `${id}: ${nodes.map(node => `${node.target.join(' ')} ${node.failureSummary}`).join(', ')}`)
  expect(problems, where).toEqual([])
}

/** Every button that can be seen is big enough for a thumb, and nothing is written smaller than 15 px. */
async function expectNothingTooSmall(page: Page, where: string) {
  for (const button of await page.getByRole('button').all()) {
    const box = await button.boundingBox()
    if (box)
      expect(Math.min(box.width, box.height), `${where}: ${await button.textContent()}`).toBeGreaterThanOrEqual(44)
  }
  const small = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('#root :not(svg *, svg, .sr-only)')]
    .filter(({ childNodes }) => [...childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.textContent!.trim() !== ''))
    .filter(element => Number.parseFloat(getComputedStyle(element).fontSize) < 15)
    .map(({ textContent }) => textContent))
  expect(small, where).toEqual([])
}

async function check(page: Page, where: string) {
  await expect(page.getByRole('heading').first()).toBeVisible()
  await expectNoProblems(page, where)
  await expectNothingTooSmall(page, where)
}

test('the way in passes the accessibility check @a11y', async ({ page }) => {
  for (const place of ['/', '/orphan', FRIENDS_LINK, '/gift/TOOLATE2', '/settings', '/privacy']) {
    await open(page, place)
    await check(page, place)
  }
})

for (const [place, heading] of SCREENS) {
  test(`${place} passes the accessibility check once he is home @a11y`, async ({ page }) => {
    await takeHimHome(page)
    await noQuestions(page)
    await expect(page.getByText('41 living')).toBeVisible()
    // Fed two hours ago, in the save itself, so that he still was when the next page opens.
    const { starter } = await readSave(page)
    await changeSave(page, { starter: { ...starter!, fedAt: starter!.fedAt - 2 * HOUR } })
    await open(page, place)
    await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible()
    await check(page, place)
  })
}

test('every state he can be in passes the accessibility check @a11y', async ({ page }) => {
  await takeHimHome(page)
  await noQuestions(page)
  await check(page, 'just fed')
  await letHimDouble(page)
  await check(page, 'doubled')
  await page.getByRole('button', { name: 'Bake or split' }).click()
  await check(page, 'bake or split')
  await page.getByRole('button', { name: /^Bake/ }).click()
  await check(page, 'what to bake')
  await page.getByRole('button', { name: /Loaf/ }).click()
  await check(page, 'a loaf')
  await page.getByRole('button', { name: 'Lovely' }).click()
  await page.getByRole('button', { name: /^Gerald,/ }).click()
  await check(page, 'talking')
  await skipTime(page, 2 * DAY)
  await check(page, 'hungry')
  await skipTime(page, 5 * DAY)
  await check(page, 'sulking')
  await page.getByRole('button', { name: /^Family/ }).click()
  await page.getByRole('button', { name: /^Bubbles/ }).click()
  await check(page, 'a relative')
})

test('sinking back and in the fridge pass the accessibility check @a11y', async ({ page }) => {
  await takeHimHome(page)
  await noQuestions(page)
  await skipTime(page, 17 * HOUR)
  await expect(page.getByRole('heading', { name: 'Sunk back' })).toBeVisible()
  await check(page, 'settled')
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('switch', { name: 'Holiday fridge' }).check()
  await page.getByRole('button', { name: 'Back' }).click()
  await check(page, 'in the fridge')
})
