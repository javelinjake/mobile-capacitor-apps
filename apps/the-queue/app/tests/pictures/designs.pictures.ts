import type { Page } from '@playwright/test'
import type { Look, Shape } from '../../src/components/person-shapes'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { test } from '@playwright/test'
import { BODY, carriedBy, CHILD_SCALE } from '../../src/components/person-shapes'
import { goTo, queueAt, TICKET } from './take'

const DOCS = fileURLToPath(new URL('../../../../../docs/the-queue/pictures/', import.meta.url))
const BRAND = new URL('../../../brand/', import.meta.url)

test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })

const save = (page: Page, name: string) => page.screenshot({ path: `${DOCS}${name}.png` })
const RUMOURS = ['bus', 'cheese', 'free'] as const

const BYPASS = queueAt(3, 24_102, { money: 84_000, bought: ['urn', 'rope', 'hi-vis', 'biscuits', 'sign', 'kettle', 'uncle', 'bacon-rolls', 'tickets'], rumours: ['bus', 'cheese'] })
const ROUND = queueAt(6, 70_000_000, { rumours: [...RUMOURS] })

/** The designs that are one screen each. */
const SCREENS: { name: string, path?: string, save: Parameters<typeof goTo>[2] }[] = [
  { name: 'qu-01-home', save: { step: 'start' } },
  { name: 'qu-02-first', save: { queue: queueAt(0, 6, { money: 5 }) } },
  { name: 'qu-03-bypass', save: { queue: BYPASS } },
  { name: 'qu-04-rumour', path: '/rumour', save: { queue: queueAt(3, 24_102, { rumours: ['bus'] }) } },
  { name: 'qu-05-front', save: { step: 'next', queue: ROUND } },
  { name: 'qu-06-places', path: '/where', save: { queue: queueAt(4, 170_000, { rumours: [...RUMOURS] }) } },
  { name: 'qu-07-buy', path: '/unlock', save: { paid: false, queue: queueAt(3, 159_999, { bought: ['urn', 'rope', 'hi-vis', 'biscuits', 'sign', 'kettle', 'uncle', 'bacon-rolls', 'tickets', 'chairs', 'loo', 'loyalty-card', 'radio', 'tea-towel', 'second-hi-vis', 'cake-rumour'] }) } },
  { name: 'qu-08-settings', path: '/settings', save: { queue: BYPASS } },
  { name: 'qu-11-clerk', save: { step: 'clerk', queue: ROUND } },
  { name: 'qu-12-ticket', save: { step: 'ticket', ticket: TICKET, queue: ROUND } },
  { name: 'qu-13-away', save: { away: { seconds: 28_800, people: 97_430, money: 2_400_000, onDoorstep: true }, queue: queueAt(3, 159_999) } },
  { name: 'qu-15-again', save: { step: 'after', ticket: TICKET, queue: ROUND } },
]

for (const screen of SCREENS) {
  test(screen.name, async ({ page }) => {
    await goTo(page, screen.path ?? '/', screen.save)
    await save(page, screen.name)
  })
}

/** The designs that are a sheet of pieces are made into the same sheet, from the game's own. */
async function sheet(page: Page, name: string, size: { width: number, height: number }, html: string) {
  await page.setViewportSize(size)
  await page.setContent(`<style>body{margin:24px;font:600 16px sans-serif;display:grid;gap:16px;color:#141414}img{display:block;width:100%}</style>${html}`)
  await save(page, name)
}

const COLOURS = { ink: '#141414', white: '#FFFFFF', queue: '#FFC72C', door: '#D7263D', brolly: '#1F6FB2', bobble: '#2E8B57', dog: '#8A4B2A' }
const draw = ({ d, fill, stroke, strokeWidth }: Shape) => `<path d="${d}" fill="${fill ? COLOURS[fill] : 'none'}" ${stroke ? `stroke="${COLOURS[stroke]}" stroke-width="${strokeWidth}"` : ''}/>`

test('qu-09-parts', async ({ page }) => {
  const looks: [Look, string][] = [['plain', 'Someone'], ['hat', 'Top hat'], ['bag', 'Shopping'], ['brolly', 'Umbrella'], ['child', 'Child'], ['dog', 'Dog'], ['tea', 'Tea'], ['bobble', 'Bobble hat']]
  const people = looks.map(([look, called]) => `<div><svg viewBox="-60 -74 120 84" style="background:${COLOURS.queue};border-radius:12px"><g transform="scale(${look === 'child' ? CHILD_SCALE : 1})">${draw({ d: BODY, fill: 'ink' })}${carriedBy(look).map(draw).join('')}</g></svg><p>${called}</p></div>`)
  await sheet(page, 'qu-09-parts', { width: 1180, height: 640 }, `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;text-align:center">${people.join('')}</div>`)
})

test('qu-10-logo', async ({ page }) => {
  const picture = (file: string, width: number) => `<img style="width:${width}px" src="data:image/svg+xml;base64,${readFileSync(new URL(file, BRAND)).toString('base64')}">`
  await sheet(page, 'qu-10-logo', { width: 600, height: 844 }, `${picture('icon.svg', 220)}${picture('logo.svg', 500)}<div style="background:#141414;padding:40px 24px">${picture('logo-on-ink.svg', 480)}</div>`)
})

test('qu-14-scenes', async ({ page }) => {
  const taken: string[] = []
  for (const queue of [queueAt(0, 4), queueAt(1, 100), queueAt(2, 2800), queueAt(3, 24_102), queueAt(4, 500_000), queueAt(5, 9_000_000)]) {
    await goTo(page, '/', { queue })
    taken.push((await page.screenshot()).toString('base64'))
  }
  await goTo(page, '/', { step: 'round', said: [0], queue: ROUND })
  taken.push((await page.screenshot()).toString('base64'))
  await sheet(page, 'qu-14-scenes', { width: 1440, height: 520 }, `<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:12px">${taken.map(picture => `<img src="data:image/png;base64,${picture}">`).join('')}</div>`)
})
