import type { Save } from '@ld/the-queue-core'
import type { Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { change, open, saveOf } from './player'

const TICKET = { wanted: 'A sit down', waited: 17_820, rumours: ['bus', 'cheese'] } as const satisfies Save['ticket']
const COAST = { place: 4, people: 200_000, arrivals: 300, money: 40_000_000, bought: ['urn', 'rope'], reached: [0, 60, 360, 1080, 2600], rumours: ['bus'] } satisfies Partial<Save['queue']>
const ROUND = { ...COAST, place: 6, people: 70_000_000, played: 17_820, reached: [0, 60, 360, 1080, 2600, 6900, 17_820] } satisfies Partial<Save['queue']>

interface Shown { name: string, path?: string, save?: Parameters<typeof change>[1], words: string }
/** Every screen, and how to get to it. */
const SCREENS: Shown[] = [
  { name: 'Start', save: { step: 'start' }, words: 'About five hours, and it ends' },
  { name: 'The first minute', save: { queue: { place: 0, people: 6, bought: [] } }, words: 'waiting' },
  { name: 'The queue', save: { queue: COAST }, words: 'To the coast' },
  { name: 'A rumour', path: '/rumour', save: { queue: COAST }, words: 'A new rumour' },
  { name: 'Where it goes', path: '/where', save: { queue: COAST }, words: 'What people think it’s for' },
  { name: 'Settings', path: '/settings', save: { queue: COAST, ticket: TICKET }, words: 'Buttons on the left' },
  { name: 'Privacy', path: '/privacy', save: { queue: COAST }, words: 'Send anonymous counts' },
  { name: 'You’ve come this far', path: '/unlock', save: { paid: false, offered: true, queue: { ...COAST, place: 3, people: 159_999, reached: [0, 60, 360, 1080] } }, words: '£2.99, once' },
  { name: 'While you were away', save: { queue: COAST, away: { seconds: 28_800, people: 97_430, money: 2_400_000, onDoorstep: true } }, words: 'While you were away, 8 hours' },
  { name: 'All the way round', save: { step: 'round', said: [0], queue: ROUND }, words: 'All the way round' },
  { name: 'You’re next', save: { step: 'next', queue: ROUND }, words: 'You’re next' },
  { name: 'The clerk', save: { step: 'clerk', queue: ROUND }, words: 'Tell her' },
  { name: 'The ticket', save: { step: 'ticket', ticket: TICKET, queue: ROUND }, words: 'She’s already looking past you.' },
  { name: 'The credits', save: { step: 'credits', ticket: TICKET, queue: ROUND }, words: 'Somebody’s uncle' },
  { name: 'After the ending', save: { step: 'after', ticket: TICKET, queue: ROUND }, words: 'You know what for.' },
]

/** With the sound off and movement off, which is when everything has to be there to read. */
async function show(page: Page, { path = '/', save = {}, words }: Shown) {
  await open(page)
  const { settings } = await saveOf(page)
  await change(page, { step: 'playing', paid: true, away: null, ...save, settings: { ...settings, sound: false, lessMovement: true } })
  await page.evaluate(() => globalThis.__theQueueTesting.pause())
  await open(page, path)
  await expect(page.getByText(words).first()).toBeVisible()
}

/** What a machine can catch: names, roles, labels and contrast. */
async function problemsOn(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  return violations.map(({ id, nodes }) => `${id}: ${nodes.map(node => `${node.target.join(' ')} ${node.failureSummary}`).join(', ')}`)
}

/** Every word on the screen that's smaller than 15 pixels, scenery included. */
function smallWordsOn(page: Page) {
  return page.evaluate(() => [...document.querySelectorAll('body *')]
    .filter(element => [...element.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()))
    .filter(element => element.checkVisibility() && !['SCRIPT', 'STYLE'].includes(element.tagName))
    .map((element) => {
      const drawnAt = element instanceof SVGGraphicsElement ? Math.abs(element.getScreenCTM()?.a ?? 1) : 1
      return { words: element.textContent, size: Number.parseFloat(getComputedStyle(element).fontSize) * drawnAt }
    })
    .filter(({ size }) => size < 14.9))
}

/** Everything to press that's smaller than 44 pixels either way. A switch is as big as the row it's on. */
function smallTargetsOn(page: Page) {
  return page.evaluate(() => [...document.querySelectorAll('button, a, input')]
    .map(element => ({ name: element.getAttribute('aria-label') ?? element.textContent, box: (element.closest('label') ?? element).getBoundingClientRect() }))
    .filter(({ box }) => box.width > 0 && Math.min(box.width, box.height) < 43.9)
    .map(({ name, box }) => `${name}: ${box.width} x ${box.height}`))
}

for (const screen of SCREENS) {
  test(`${screen.name} passes the access list`, async ({ page }) => {
    // 1. Set up: the screen, with sound and movement off
    await show(page, screen)
    // 2. Check: a screen reader has everything it needs, and there's enough contrast
    expect(await problemsOn(page)).toEqual([])
    // 3. Check: nothing's too small to read or to press
    expect(await smallWordsOn(page)).toEqual([])
    expect(await smallTargetsOn(page)).toEqual([])
    // 4. Check: nothing's moving
    expect(await page.evaluate(() => document.getAnimations().filter(one => one.playState === 'running').length)).toBe(0)
  })

  test(`${screen.name} still fits with the phone’s biggest text`, async ({ page }) => {
    // 1. Set up: the screen, with words and everything else as big as they get on an iPhone
    await show(page, screen)
    await page.addStyleTag({ content: 'html { font-size: 140% !important }' })
    // 2. Check: nothing goes off the side, and every button can be got to
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
    for (const button of await page.getByRole('button').all()) {
      // More than once if need be: something above it may still be arriving.
      await expect(async () => {
        await button.scrollIntoViewIfNeeded()
        await expect(button).toBeInViewport({ ratio: 0.9, timeout: 500 })
      }).toPass({ timeout: 10_000 })
    }
  })
}

test('less movement starts on if the phone asks for it, and can be switched off', async ({ page }) => {
  // 1. Set up: a phone with Reduce Motion on
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, '/settings')
  const lessMovement = page.getByRole('switch', { name: 'Less movement' })
  await expect(lessMovement).toBeChecked()
  // 2. Switch it off, and it stays off
  await lessMovement.click()
  await open(page, '/settings')
  await expect(lessMovement).not.toBeChecked()
})

test('the settings do what they say', async ({ page }) => {
  // 1. Set up: a price that's short, on the right, in a crowd
  await show(page, { name: 'The queue', save: { queue: { ...COAST, bought: ['urn', 'rope', 'hi-vis', 'biscuits', 'sign', 'kettle', 'uncle', 'bacon-rolls', 'tickets', 'chairs', 'loo', 'loyalty-card', 'radio'] } }, words: 'To the coast' })
  const people = page.locator('main svg[role="img"] path[d^="M-8 -41"]')
  const before = { left: (await page.getByText('£84k', { exact: true }).boundingBox())!.x, people: await people.count() }
  // 2. Switch three of them on
  await page.getByRole('button', { name: 'Settings' }).click()
  for (const name of ['Bigger people', 'Plain numbers', 'Buttons on the left'])
    await page.getByRole('switch', { name }).click()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  // 3. In full, on the left, and fewer of them
  expect((await page.getByText('£84,000', { exact: true }).boundingBox())!.x).toBeLessThan(before.left)
  expect(await people.count()).toBeLessThan(before.people)
})

test('a screen reader hears how things are, and not every person', async ({ page }) => {
  await show(page, { name: 'The queue', save: { queue: { ...COAST, people: 200_000, arrivals: 0.0001, takings: 0.000_001, money: 10, bought: ['urn'] } }, words: 'To the coast' })
  await expect(page.getByRole('img', { name: '200,000 waiting. You can afford the rope and two posts.' })).toBeVisible()
  expect(await page.getByRole('img').count()).toBeLessThan(8)
})
