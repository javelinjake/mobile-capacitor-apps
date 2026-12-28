import type { Save } from '@ld/little-fixing-core'
import { bigDayWords, longestNightGame as game, rooms, scenes, talkBigDay, village } from '@ld/little-fixing-core'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LOOK_FIRST, mainButton } from '@/features/buttons/main-button'
import { updatePrefs } from '@/lib/prefs'
import { lampsOf, planTree, whoseLampIsAt } from '@/world/art/big-days/longest-night/tree'
import { places } from '@/world/places'
import { standInCanvas } from '../canvas'
import { openPage } from '../page'

beforeEach(standInCanvas)
afterEach(() => {
  cleanup()
  updatePrefs({ isSteady: false })
  vi.restoreAllMocks()
})

const ID = 'longest-night'
const PAGE = { kind: 'big-day', day: ID, thing: 'tree' } as const
const HERE = { room: 'street', at: { x: 23, y: 11 }, facing: 'up' } as const
const NEAR: Partial<Save> = { day: 55, minute: 16 * 60 + 5, open: ['home', 'street', 'allotments'], seen: scenes.map(({ id }) => id) }
const all = Object.fromEntries(village.parts.map(({ id, plastic, pieces = 1 }) => [id, { day: 1, plastic, pieces }]))
const EVERYTHING: Partial<Save> = { ...NEAR, open: village.areas.map(({ id }) => id), hasTicket: true, fitted: all }
const told = (...who: string[]) => ({ bigDays: { [ID]: { year: 1, went: 'early', isGoing: true, told: { year: 1, who } } } }) as Partial<Save>
const opened = (changes: Partial<Save> = {}) => openPage(PAGE, { save: { ...NEAR, ...changes }, here: HERE })
type Page = ReturnType<typeof opened>

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const says = () => screen.getByRole('status').textContent
const picture = () => screen.getByTestId('big-day-picture').getAttribute('aria-label')
const a = ({ container }: Page) => fireEvent.click(mainButton(container, LOOK_FIRST)!)
const key = (which: string) => fireEvent.keyDown(document.activeElement === document.body ? screen.getByRole('dialog') : document.activeElement!, { key: which })
const fromThem = (page: Page, who: 'Bex' | 'Len' | 'Wren') => bigDayWords[ID]!.toYou!.says(village, page.shown().save, who)!

describe('the page for the Longest Night', () => {
  it('puts the star on, lights Bex’s lamp with what she has to say, and sends you round', () => {
    // 1. Set up: the page as it opens, with the star you printed
    const page = opened({ bigDays: { [ID]: { year: 0, made: { year: 1, item: 'tree-star' } } } })
    const before = picture()

    // 2. Do one thing: A, A, and A again
    a(page)
    const top = says()
    a(page)
    const bex = says()
    a(page)

    // 3. Check: the star went on, she said her one thing, it is written down, and the evening is still going
    expect(before).toContain('nothing on the top')
    expect(top).toBe(bigDayWords[ID]!.also!.star![0]!.words)
    expect(bex).toBe(`Bex: ${fromThem(page, 'Bex')}`)
    expect(page.shown().page).toBeNull()
    expect(page.shown().save.bigDays[ID]).toMatchObject({ went: 'early', isGoing: true, told: { year: 1, who: ['Bex'] } })
  })

  it('says it again for a lamp that is lit, and where to look for one that is not', () => {
    // 1. Set up: Bex and Len have said theirs, and nobody has ever been to the harbour
    const page = opened(told('Bex', 'Len'))

    // 2. Do one thing: tap three lamps
    press('Len’s lamp, lit')
    const lit = says()
    press('Wren’s lamp, not lit yet')
    const dark = says()
    fireEvent.click(screen.getAllByRole('button', { name: 'A lamp with its label turned round' })[0]!)

    // 3. Check: what he said, where she is, and nothing about somebody you have not met
    expect(lit).toBe(`Len: ${fromThem(page, 'Len')}`)
    expect(dark).toBe('Wren’s isn’t lit yet. Wren is out there tonight: the high street.')
    expect(says()).toContain('haven’t met')
    expect(page.shown().save.bigDays[ID]!.told!.who).toEqual(['Bex', 'Len'])
  })

  it('goes round the lamps with the arrows, and down to the buttons under them', () => {
    // 1. Set up: the page half way through the evening, with the light corners on “Go round”
    const page = opened(told('Bex', 'Len'))
    const first = mainButton(page.container, LOOK_FIRST)!.textContent

    // 2. Do one thing: up into the tree, to the top of it, and down again
    for (let up = 0; up < 5; up++)
      key('ArrowUp')
    const top = says()
    for (let down = 0; down < 5; down++)
      key('ArrowDown')

    // 3. Check: Len is at the top on the right, and down gets back to a button
    expect(first).toBe('Go round')
    expect(top).toBe(`Len: ${fromThem(page, 'Len')}`)
    expect(mainButton(page.container, LOOK_FIRST)!.textContent).toMatch(/Light the rest|Go round/)
  })

  it('ends on the hill once the lighthouse is lit, whoever you had not got to', () => {
    // 1. Set up: everything mended, and only Bex heard
    const page = opened({ ...EVERYTHING, ...told('Bex') })

    // 2. Do one thing: go up the hill, and press on until it is over
    press('Up the hill')
    const seen = [picture()]
    let presses = 0
    while (page.shown().page && presses++ < 10) {
      a(page)
      if (page.shown().page)
        seen.push(picture())
    }
    for (let frame = 0; frame < 30; frame++)
      act(() => page.session.tick(0.05))

    // 3. Check: all the lamps came on, the light went round, and you are standing on the hill
    expect(seen[0]).toContain('All twenty')
    expect(seen.at(-1)).toContain('its light goes slowly round')
    expect(page.shown().save.bigDays[ID]).toMatchObject({ year: 1, went: 'lit' })
    expect(page.shown().room).toBe('observatory')
  })

  it('ends under the tree without the light, and counts what you have mended', () => {
    // 1. Set up: three things mended, and no lighthouse
    const fitted = Object.fromEntries(Object.entries(all).slice(0, 3))
    const page = opened({ ...told('Bex'), fitted })

    // 2. Do one thing: light the rest, and listen
    press('Light the rest')
    const heard = [says()]
    while (screen.queryByRole('button', { name: 'Go on' })) {
      press('Go on')
      heard.push(says())
    }
    press('Stay a bit')

    // 3. Check: everybody is under the tree, three things work that did not, and it is written down
    expect(heard.join(' ')).toContain('There are 3 things out there that work, and didn’t.')
    expect(page.shown().save.bigDays[ID]!.went).toBe('up-there')
    expect(page.shown().room).toBe('street')
  })

  it('has all of it there at once with Steady lights, and never asks for another frame', () => {
    // 1. Set up: Steady lights, and somebody watching for frames
    updatePrefs({ isSteady: true })
    const frames = vi.spyOn(window, 'requestAnimationFrame')
    const page = opened({ ...EVERYTHING, ...told('Bex') })
    frames.mockClear()

    // 2. Do one thing: go up the hill, to the last of it
    press('Up the hill')
    a(page)
    a(page)

    // 3. Check: it is all said and shown, and nothing on the page moved by itself
    expect(picture()).toContain('goes slowly round')
    expect(frames).not.toHaveBeenCalled()
  })

  it('opens where you were when you come back to it', () => {
    // 1. Set up: the first lamp lit, and then away to talk to Len
    const page = opened(told('Bex'))
    press('Go round')
    const { save } = talkBigDay(village, page.shown().save, 'Len')!
    cleanup()

    // 2. Do one thing: open it again
    openPage(PAGE, { save, here: HERE })

    // 3. Check: nothing to put on the top, and his is lit
    expect(screen.queryByRole('button', { name: 'Put it on the top' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Len’s lamp, lit' })).toBeTruthy()
    expect(picture()).toContain('2 of its twenty lamps are lit: Bex, Len.')
  })
})

describe('the big tree in its picture', () => {
  it('has twenty lamps on it, none over another, on every size of screen', () => {
    // 1. Set up: a small phone, an ordinary one, and both of them sideways
    const sizes = [[151, 142], [160, 150], [187, 240], [166, 187], [142, 160], [211, 195]] as const

    // 2. Do one thing: work out where they all go, and put a finger on the middle of each
    const found = sizes.map(([width, height]) => {
      const plan = planTree(width, height)
      const lamps = lampsOf(plan)
      const overlaps = lamps.filter((one, index) => lamps.slice(index + 1).some(other => Math.abs(one.x - other.x) < 19 && Math.abs(one.y - other.y) < 21))
      const outside = lamps.filter(({ x, y }) => x < 0 || y < 20 || x + 20 > width || y + 23 > height)
      return { overlaps: overlaps.length, outside: outside.length, touched: lamps.map(({ x, y }) => whoseLampIsAt(plan, { x: x + 10, y: y + 11 })) }
    })

    // 3. Check: twenty of them, all on the picture, and each finger is on the right one
    expect(found).toEqual(sizes.map(() => ({ overlaps: 0, outside: 0, touched: game.NEIGHBOURS })))
  })
})

describe('the village on the Longest Night', () => {
  it('has a jar beside everything you have mended, once it has begun, and none by what you have not', () => {
    // 1. Set up: the allotments with the water butt mended, before four o’clock and after it
    const { sprites } = places.allotments
    const jar = (part: string) => sprites.find(({ name }) => name === `big-${ID}-jar-${part}`)!
    const at = (minute: number) => ({ save: opened({ minute, fitted: { 'water-butt-tap': all['water-butt-tap']! } }).shown().save, now: 0, isCalm: true, lamps: 1, you: { x: 0, y: 0 } })
    const [early, late] = [at(15 * 60), at(17 * 60)]

    // 2. Do one thing: look for the two jars
    const seen = [early, late].map(moment => ['water-butt-tap', 'scarecrow-hand'].map(part => jar(part).now!(moment)))

    // 3. Check: one, and only when it is dark
    expect(seen).toEqual([[null, null], ['jar', null]])
  })

  it('has a lamp beside everything you mended out of doors, in every village down the line too', () => {
    // 1. Set up: whatever there is to mend under the sky, at home and away
    const out = Object.values(rooms).filter(({ outside }) => outside).flatMap(({ id, things }) => things.flatMap(({ use }) => use.kind === 'part' ? [[id, use.part] as const] : []))

    // 2. Do one thing: look for the one jar beside each
    const dark = out.filter(([room, part]) => places[room].sprites.filter(({ name }) => name === `big-${ID}-jar-${part}`).length !== 1)

    // 3. Check: nothing is left in the dark, and Nether Creak’s bell and Great Wobbling’s winch were among them
    expect(dark).toEqual([])
    expect(out.map(([, part]) => part)).toEqual(expect.arrayContaining(['ferry-bell-bracket', 'cable-car']))
  })

  it('has a star on its tree that night and the day after, and Dov’s lobster if you never came', () => {
    // 1. Set up: the top of the tree, having been with a star, and never having been at all
    const top = places.street.sprites.find(({ name }) => name === 'tree-top')!
    const on = (day: number, bigDays: object) => ({ save: opened({ day, bigDays: bigDays as Save['bigDays'] }).shown().save, now: 0, isCalm: true, lamps: 1, you: { x: 0, y: 0 } })
    const been = { [ID]: { year: 1, went: 'early', made: { year: 1, item: 'tree-star' } } }

    // 2. Do one thing: look up, the day before, on the night, and the day after
    const [yours, theirs] = [been, {}].map(bigDays => [54, 55, 56].map(day => top.now!(on(day, day === 54 ? {} : bigDays))))

    // 3. Check: nothing until somebody puts it there
    expect(yours).toEqual([null, 'star', 'star'])
    expect(theirs).toEqual([null, null, 'lobster'])
  })
})
