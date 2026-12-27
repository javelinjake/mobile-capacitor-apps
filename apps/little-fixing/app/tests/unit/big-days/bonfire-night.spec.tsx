import type { bonfireGame, Save } from '@ld/little-fixing-core'
import { bigDayWords, bonfireGame as game, wishWords } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LOOK_FIRST, mainButton } from '@/features/buttons/main-button'
import { updatePrefs } from '@/lib/prefs'
import { planRack, whatIsAt } from '@/world/art/big-days/bonfire-night/rack'
import { pleasing } from '../big-day-hands'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

beforeEach(standInCanvas)
afterEach(() => {
  cleanup()
  updatePrefs({ isSteady: false })
  vi.restoreAllMocks()
})

const PAGE = { kind: 'big-day', day: 'bonfire-night', thing: 'rack' } as const
const HERE = { room: 'harbour', at: { x: 24, y: 10 }, facing: 'up' } as const
const save: Partial<Save> = { day: 47, minute: 18 * 60 + 5, open: ['home', 'street', 'allotments', 'harbour'], hasTicket: true }
const opened = (changes: Partial<Save> = {}) => openPage(PAGE, { save: { ...save, ...changes }, here: HERE })
type Page = ReturnType<typeof opened>

const words = bigDayWords['bonfire-night']!
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const says = () => screen.getByRole('status').textContent
const picture = () => screen.getByTestId('big-day-picture').getAttribute('aria-label')
const a = ({ container }: Page) => fireEvent.click(mainButton(container, LOOK_FIRST)!)
const key = (which: string) => fireEvent.keyDown(document.activeElement === document.body ? screen.getByRole('dialog') : document.activeElement!, { key: which })

const NAMES: Record<bonfireGame.Kind, RegExp> = { fountain: /^Fountain/, wheel: /^Wheel/, candle: /^Candle/, rocket: /^Rocket/, willow: /^Willow/, crackler: /^Crackler/, whistler: /^Whistler/ }
const setOut = (order: bonfireGame.Order) => order.forEach(kind => press(NAMES[kind!]))
/** From the first match to the bonfire, however slowly. */
function watchItAll() {
  press('Here goes')
  while (screen.queryByRole('button', { name: /^Light the (next|last) one$/ }))
    press(/^Light the (next|last) one$/)
  press('Was that all?')
}

describe('the page for Bonfire Night', () => {
  it('goes up in the order you said, and pleasing all five of them is written down', () => {
    // 1. Set up: ten in the sand, in an order that has all five wishes in it
    const page = opened()
    const [box, wishes] = [game.boxFor(page.shown().save), game.wishesFor(page.shown().save)]
    setOut(pleasing(box, wishes))

    // 2. Do one thing: light the lot, and then the bonfire
    press('Ready')
    watchItAll()
    press('And the bonfire')
    press('Light it now')
    press('Stand by the fire')
    act(() => page.session.tick(0.05))

    // 3. Check: the page has gone, it is in the save, and three quarters of an hour went by
    expect(page.shown().page).toBeNull()
    expect(page.shown().save.bigDays['bonfire-night']).toEqual({ year: 1, went: 'everybody' })
    expect(page.shown().save.minute).toBe(save.minute! + 45)
  })

  it('gets to the end with nothing but A, for somebody who never thinks about it at all', () => {
    // 1. Set up: the page, and somebody with one thumb
    const page = opened()

    // 2. Do one thing: press A until it is all over
    let presses = 0
    while (page.shown().page && presses++ < 60)
      a(page)

    // 3. Check: ten in the sand, ready, ten up, dark, the guy, the fire and home, and it counts as been
    expect(presses).toBe(10 + 1 + 10 + 1 + 1 + 1 + 1)
    expect(page.shown().save.bigDays['bonfire-night']!.went).toMatch(/^(everybody|most|few)$/)
  })

  it('is set out with the arrows: up to a tube, A, and A again for what goes in it', () => {
    // 1. Set up: a fountain in number one, and the light corners on number two
    const page = opened()
    press(NAMES.fountain)

    // 2. Do one thing: go up to the tubes, along to number eight, and put a rocket there
    key('ArrowUp')
    key('ArrowRight')
    key('ArrowRight')
    const tube = document.activeElement!.textContent
    a(page)
    key('ArrowRight')
    key('ArrowRight')
    key('ArrowRight')
    a(page)

    // 3. Check: the button said which one it was, and that is where it went
    expect(tube).toMatch(/^Number \d+: empty$/)
    const number = Number(/\d+/.exec(tube!)![0])
    const { bookmark } = page.shown().save.bigDays['bonfire-night']!
    expect(bookmark![0]).toBe('f')
    expect(bookmark![number - 1]).not.toBe('-')
  })

  it('tells you what somebody would like when you ask, and they thank you when they have got it', () => {
    // 1. Set up: the first of the five
    const page = opened()
    const [box, wishes] = [game.boxFor(page.shown().save), game.wishesFor(page.shown().save)]
    const { who } = wishes[0]!

    // 2. Do one thing: ask them, and then put out an order with it in
    press(new RegExp(`^${who}, who is waiting`))
    const asked = says()
    setOut(pleasing(box, wishes))

    // 3. Check: they said it in their own words, and now their button says that they have it
    expect(asked).toBe(`${who}: ${wishWords(wishes[0]!).words}`)
    expect(screen.getByRole('button', { name: `${who}, who has got what they asked for` })).toBeTruthy()
    expect(picture()).toContain('5 of the five have it now')
  })

  it('says how many are pleased once all ten are out, and changes two over at a press until it is all five', () => {
    // 1. Set up: an order for all five of them, but with the first two that are not alike the wrong way round
    const page = opened()
    const [box, wishes] = [game.boxFor(page.shown().save), game.wishesFor(page.shown().save)]
    const right = pleasing(box, wishes)
    const swaps = right.slice(1).map((_, at) => right.with(at, right[at + 1]!).with(at + 1, right[at]!))
    const wrong = swaps.findIndex((order, at) => game.howItWent(wishes, order) !== 'everybody' && order.indexOf(right[at]!) === at + 1)
    setOut(swaps[wrong]!)
    const before = says()

    // 2. Do one thing: go to the first of the two, and ask for the one that ought to be there
    press(new RegExp(`^Number ${wrong + 1}:`))
    const chosen = says()
    press(NAMES[right[wrong] as bonfireGame.Kind])

    // 3. Check: she had said there was a way, the page said how to change them, and now it is five out of five and still ten in the sand
    expect(before).toMatch(/pleased.* There is a way to please all five/)
    expect(chosen).toContain('they’ll change places')
    expect(says()).toContain('five out of five')
    expect(page.shown().save.bigDays['bonfire-night']!.bookmark).toBe(game.asBookmark(right))
  })

  it('has Kit fill in whatever you did not, and lets you go back and change it before anything is lit', () => {
    // 1. Set up: one rocket, in number one, and nothing else
    opened()
    press(NAMES.rocket)

    // 2. Do one thing: say that it is ready, and then think again
    press('Ready')
    const helped = says()
    press('Change it')

    // 3. Check: Kit said so, and it is still only the rocket that is out
    expect(helped).toContain('Kit: There’s a few gaps')
    expect(picture()).toContain('1 of them has a firework in it')
  })

  it('keeps what you had set out when you wander off, and puts it back when you come again', () => {
    // 1. Set up: three out, and the page closed on them
    const before = opened()
    press(NAMES.willow)
    press(NAMES.whistler)
    press(NAMES.wheel)
    const kept = before.shown().save.bigDays['bonfire-night']!
    cleanup()

    // 2. Do one thing: open it again on a save that was left like that
    opened({ bigDays: { 'bonfire-night': kept } })

    // 3. Check: the same three are in the same three tubes
    expect(screen.getAllByRole('button', { name: /^Number/ }).slice(0, 4).map(tube => tube.textContent)).toEqual(['Number 1: a weeping willow', 'Number 2: the whistler', 'Number 3: a Catherine wheel', 'Number 4: empty'])
  })

  it('never burns the hat: somebody has yours off him first, and if you had none, Fitz has his own back', () => {
    // 1. Set up: a way of getting as far as the bonfire, on a night with your hat on him and a night without
    function theLastMinute(made: Partial<Save>) {
      opened(made)
      press('Ready')
      watchItAll()
      press('And the bonfire')
      const said = says()!
      cleanup()
      return said
    }

    // 2. Do one thing: get there both times
    const yours = theLastMinute({ bigDays: { 'bonfire-night': { year: 0, made: { year: 1, item: 'guys-hat' } } } })
    const lent = theLastMinute({})

    // 3. Check: it is a very good hat, so one of four people could not bear it, and Fitz only wanted his back
    expect(words.also!.hat!.map(({ who, words: said }) => `${who}: ${said}`)).toContain(yours)
    expect(lent).toContain('Fitz: One moment.')
  })
})

describe('the picture of the ten tubes', () => {
  const sizes = [[142, 160], [187, 215], [160, 118], [211, 195], [250, 130], [320, 300]] as const

  it.each(sizes)('has all ten tubes and all five people inside it, and under your finger: %i by %i', (width, height) => {
    // 1. Set up: the picture at one size
    const plan = planRack(width, height)
    const { tubes, askers } = plan

    // 2. Do one thing: put a finger on the middle of each of them
    const tubeUnder = Array.from({ length: game.PLACES }, (_, tube) => whatIsAt(plan, { x: tubes.left + (tube % 5 + 0.5) * tubes.apart, y: tubes.top + (Math.floor(tube / 5) + 0.5) * tubes.tall }))
    const askerUnder = Array.from({ length: 5 }, (_, asker) => whatIsAt(plan, { x: askers.left + (asker + 0.5) * askers.apart, y: askers.top + 8 }))

    // 3. Check: each one is the one you meant, and the last row is not off the bottom
    expect(tubeUnder).toEqual(Array.from({ length: game.PLACES }, (_, tube) => ({ tube })))
    expect(askerUnder).toEqual(Array.from({ length: 5 }, (_, asker) => ({ asker })))
    expect(tubes.top + tubes.tall * 2).toBeLessThanOrEqual(height)
    expect(Math.min(tubes.left, askers.left)).toBeGreaterThanOrEqual(0)
    expect(askers.top).toBeGreaterThanOrEqual(0)
  })
})
