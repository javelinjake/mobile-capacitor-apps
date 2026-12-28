import type { Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { checksum } from '@ld/offline'
import { expect, test } from '@playwright/test'
import { player } from './game'

/** A December morning, with the tram running, the sandbank open and everywhere to go. */
const DECEMBER = { day: 52, rewards: ['harbour'], open: ['home', 'street', 'harbour', 'allotments', 'station', 'works', 'pier', 'observatory', 'lighthouse'] }

for (const [way, width, height] of [['upright', 320, 568], ['sideways', 667, 375]] as const) {
  test(`${way} on the smallest phone, all of "Loose or snug?" is in sight at once`, async ({ page }) => {
    // 1. Set up: the sixth day, at the printer in the garage, with a job whose fit is not settled yet
    await page.setViewportSize({ width, height })
    await keep(page, 'day-six.json')
    await page.goto('/')
    await page.getByRole('button', { name: /^Carry on/ }).click()
    await player(page).pressA('Use the printer')

    // 2. Do one thing: go to the bench
    await page.getByRole('button', { name: 'To the bench' }).click()

    // 3. Check: every gap and the test ring can be seen, with nothing under the soft edge at the bottom
    const ring = page.getByRole('button', { name: 'Test ring' })
    await expect(ring).toBeInViewport({ ratio: 1 })
    for (const gap of await page.getByRole('group', { name: 'How much room to leave' }).locator('label').all())
      await expect(gap).toBeInViewport({ ratio: 1 })
    expect(await ring.evaluate((button) => {
      const box = button.closest('.lf-more')!
      const soft = Number(/([\d.]+)px\)/.exec(getComputedStyle(box).maskImage)![1])
      return box.getBoundingClientRect().bottom - soft - button.getBoundingClientRect().bottom
    })).toBeGreaterThanOrEqual(0)
  })
}

for (const [way, width, height] of [['upright', 320, 568], ['sideways', 667, 375]] as const) {
  test(`${way} on the smallest phone, nothing you slide to measure starts at the edge of the screen`, async ({ page }) => {
    // 1. Set up: the sixth day, in front of the coffee machine, with its knob asked for and not measured
    await page.setViewportSize({ width, height })
    await keep(page, 'day-six.json', { minute: 700, asked: ['steam-tap-knob'], measured: [], carrying: [], fitted: { 'gate-handle': { day: 1, plastic: 'ASA', pieces: 1 } } }, { room: 'cafe', at: { x: 7, y: 4 }, facing: 'up' })
    await page.goto('/')
    await page.getByRole('button', { name: /^Carry on/ }).click()

    // 2. Do one thing: start to measure it
    await player(page).pressA('Measure')
    const slider = page.getByRole('slider', { name: 'Callipers' })
    await expect(slider).toBeVisible()

    // 3. Check: both ends of the slider are 40 points or more from the sides, where Android takes a slide for Back
    const { x, width: wide } = (await slider.boundingBox())!
    expect(x).toBeGreaterThanOrEqual(40)
    expect(width - x - wide).toBeGreaterThanOrEqual(40)
  })
}

for (const words of ['normal', 'large'] as const) {
  test(`on the smallest phone in ${words} words, no name on the map is on top of another`, async ({ page }) => {
    // 1. Set up: a December morning, with the tram running, the sandbank open and most places mended
    await page.setViewportSize({ width: 320, height: 568 })
    await page.addInitScript(words => localStorage.setItem('lf-prefs', JSON.stringify({ words })), words)
    await keep(page, 'day-six.json', DECEMBER)
    await page.goto('/')
    await page.getByRole('button', { name: /^Carry on/ }).click()

    // 2. Do one thing: open the map
    await page.getByRole('button', { name: /^B(?::|$)/ }).click()
    await page.getByRole('radio', { name: 'Map' }).check({ force: true })

    // 3. Check: all ten names are there, the sandbank with them, and none covers any of another
    const names = page.getByRole('list', { name: 'The village' }).getByRole('listitem')
    await expect(names).toHaveCount(10)
    await expect(names.last()).toContainText('and the sandbank')
    expect(await names.evaluateAll((all) => {
      const boxes = all.map(one => ({ name: one.textContent, box: one.getBoundingClientRect() }))
      return boxes.flatMap(({ name, box }, index) => boxes.slice(index + 1)
        .filter(({ box: other }) => box.left < other.right && other.left < box.right && box.top < other.bottom && other.top < box.bottom)
        .map(other => `${name} and ${other.name}`))
    })).toEqual([])
  })
}

const IN = { day: 50, plastic: 'PLA', pieces: 1, isNeat: true }
test('on the smallest phone in large words, "Show me one" is in sight on a plate from the puzzle tin', async ({ page }) => {
  // 1. Set up: beside the workbench in January, after the light, on a date with a plate to pack
  await page.setViewportSize({ width: 320, height: 568 })
  await page.addInitScript(() => localStorage.setItem('lf-prefs', JSON.stringify({ words: 'large' })))
  await page.clock.setFixedTime(new Date('2026-12-27T12:00:00Z'))
  await keep(page, 'day-six.json', { day: 57, asked: [], fitted: { 'shelf-pegs': IN, 'printer-feet': IN, 'lens-gear': { ...IN, pieces: 8 } }, seen: ['first-morning', 'the-light'] }, { room: 'bedroom', at: { x: 10, y: 4 }, facing: 'up' })
  await page.goto('/')
  await page.getByRole('button', { name: /^Carry on/ }).click()
  await player(page).listen()

  // 2. Do one thing: take the lid off
  await player(page).pressA('Open the puzzle tin')

  // 3. Check: the whole of the button can be seen, and so can both of those under it
  await expect(page.getByRole('dialog', { name: 'A plate to pack' })).toBeVisible()
  for (const name of ['Show me one', 'Not now', 'All of them, first'])
    await expect(page.getByRole('button', { name })).toBeInViewport({ ratio: 1 })
  expect(await page.locator('.lf-more').evaluate(box => box.scrollHeight - box.clientHeight)).toBeLessThanOrEqual(0)
})

test('on the smallest phone in large words, all three buttons under the notebook are in sight', async ({ page }) => {
  // 1. Set up: somebody who has been to the beach and has a drawing, so there are Finds and Drawings beside Close
  await page.setViewportSize({ width: 320, height: 568 })
  await page.addInitScript(() => localStorage.setItem('lf-prefs', JSON.stringify({ words: 'large' })))
  await keep(page, 'day-six.json', { designs: ['toast-rack'], beach: { day: 5, taken: [], bits: 0 } })
  await page.goto('/')
  await page.getByRole('button', { name: /^Carry on/ }).click()

  // 2. Do one thing: open the notebook
  await page.getByRole('button', { name: /^B(?::|$)/ }).click()

  // 3. Check: each of them is all there, with nothing off the side of the page
  for (const name of ['Finds', 'Drawings', 'Close'])
    await expect(page.getByRole('button', { name, exact: true })).toBeInViewport({ ratio: 1 })
  const close = (await page.getByRole('button', { name: 'Close', exact: true }).boundingBox())!
  expect(close.x + close.width).toBeLessThanOrEqual(320 - 8 - 14)
})

test('at the tram stop, the stops are one under another with every word in sight', async ({ page }) => {
  // 1. Set up: a December morning on the smallest phone, facing the tram stop on the high street, with everywhere open
  await page.setViewportSize({ width: 320, height: 568 })
  await keep(page, 'day-six.json', DECEMBER, { room: 'street', at: { x: 30, y: 17 }, facing: 'right' })
  await page.goto('/')
  await page.getByRole('button', { name: /^Carry on/ }).click()

  // 2. Do one thing: look at where it goes
  await player(page).pressA('Catch the tram')

  // 3. Check: each stop starts below the one before, and none of them goes off the side of the screen
  const stops = page.getByRole('list', { name: 'Stops' }).getByRole('listitem')
  await expect(stops).toHaveCount(4)
  const boxes = await stops.evaluateAll(all => all.map(one => one.getBoundingClientRect().toJSON() as DOMRect))
  expect(boxes.slice(1).map((box, index) => box.top >= boxes[index]!.bottom)).toEqual([true, true, true])
  expect(boxes.map(({ left, right }) => left >= 0 && right <= 320)).toEqual([true, true, true, true])
})

test('the pegboard has its rows one under another, and a thumb can scroll it', async ({ page }) => {
  // 1. Set up: the same morning, in your bedroom, with something else to mend at home in the notebook
  await keep(page, 'day-six.json', { ...DECEMBER, asked: ['kettle-lid-knob'] }, { room: 'bedroom', at: { x: 5, y: 1 }, facing: 'up' })
  await page.goto('/')
  await page.getByRole('button', { name: /^Carry on/ }).click()

  // 2. Do one thing: look at the pegboard
  await player(page).pressA('Look at the pegboard')

  // 3. Check: the hooks for your house and the side quests are under the sixty, and nothing stops the page from being pushed up to them
  const rows = page.getByRole('dialog').getByRole('list', { name: /^Hooks/ })
  await expect(rows).toHaveCount(3)
  const drawn = await rows.evaluateAll(all => all.map(one => ({ box: one.getBoundingClientRect().toJSON() as DOMRect, touch: getComputedStyle(one).touchAction })))
  expect(drawn.slice(1).map(({ box }, index) => box.top >= drawn[index]!.box.bottom)).toEqual([true, true])
  expect(drawn.map(({ touch }) => touch)).toEqual(['auto', 'auto', 'auto'])
})

/** Leaves a village where the app keeps its own, as if you had been playing on this phone already. */
async function keep(page: Page, file: string, patch: object = {}, here?: object) {
  const kept = JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8')) as { save: object, here: object }
  const payload = { ...kept, here: here ?? kept.here, save: { ...kept.save, ...patch } }
  const record = JSON.stringify({ v: 1, seq: 1, sum: checksum(JSON.stringify(payload)), payload })
  await page.addInitScript(kept => localStorage.setItem('CapacitorStorage.lf:village.a', kept), record)
}

for (const [way, width, height, words] of [['upright', 320, 568, 'normal'], ['upright', 320, 568, 'large'], ['sideways', 667, 375, 'normal'], ['sideways', 844, 390, 'large']] as const) {
  test(`${way} at ${width} wide in ${words} words, all three things to say to the other light are in sight at once`, async ({ page }) => {
    // 1. Set up: a February evening in the lens room, with the wheel made and every letter known, and “Who is that?” to answer
    await page.setViewportSize({ width, height })
    await page.addInitScript(words => localStorage.setItem('lf-prefs', JSON.stringify({ words })), words)
    const went = (day: number, plastic: string, pieces = 1) => ({ day, plastic, pieces })
    await keep(page, 'day-six.json', {
      ...DECEMBER,
      day: 66,
      minute: 19 * 60,
      seen: ['the-light', 'last-tram', 'another-light', 'answering'],
      fitted: { 'lens-gear': went(46, 'Nylon', 8), 'shutter-slats': went(57, 'PETG'), 'shutter-handle': went(58, 'Nylon'), 'code-wheel': went(64, 'PLA') },
      flashes: { letters: 'HELOWISTA', said: { hello: { day: 65, answer: 'HELLO' } } },
    }, { room: 'lens-room', at: { x: 4, y: 0 }, facing: 'up' })
    await page.goto('/')
    await page.getByRole('button', { name: /^Carry on/ }).click()

    // 2. Do one thing: read the light
    await player(page).pressA('Read the light')

    // 3. Check: all three answers can be seen, whole
    const answers = page.getByRole('list', { name: 'Say something back' }).getByRole('button')
    await expect(answers).toHaveCount(3)
    for (const answer of await answers.all())
      await expect(answer).toBeInViewport({ ratio: 1 })
  })
}
