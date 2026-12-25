import type { RoomId, Thing } from '../src/places/types'
import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { isThere, walkTo } from '../src/places/looking'
import { rooms } from '../src/places/rooms'
import { press } from '../src/play/press'
import { rules, village } from '../src/rules/village'
import { hasGotRound } from '../src/story/when'
import { everywhere, fitted, printers, saveWith } from './save-with'

const allParts = village.parts.map(({ id }) => id)
const thing = (room: RoomId, id: string) => rooms[room].things.find(candidate => candidate.id === id)!
const reads = (save: Save, what: Thing) => press(village, save, { thing: what }, 0.5).says.map(({ words }) => words).join(' ')

/** Day 20, with everything mended long ago but this one, which went in so many mornings ago. */
function mendedAgo(part: string, mornings: number): Save {
  const gear = fitted(part)[part]!
  return saveWith({ day: 20, open: everywhere, place: 'works-3', printers: printers(24), asked: ['lens-gear'], fitted: { ...fitted(...allParts), [part]: { ...gear, day: 20 - mornings } } })
}

/** Every line that waits for the morning, wherever it is. */
const waiting = Object.values(rooms).flatMap(({ id: room, things }) => things.flatMap(({ id, use }) =>
  use.kind === 'look' ? (use.later ?? []).flatMap(({ after, nextDay, says }) => nextDay ? [{ room, id, after, says }] : []) : []))

describe('word getting round', () => {
  it('takes until the next morning, and for the lamp gear it takes all eight pieces as well', () => {
    // 1. Set up: a foot fitted today and yesterday, and yesterday's lamp gear with seven pieces and with eight
    const gear = { ...fitted('lens-gear')['lens-gear']!, day: 19 }
    const lamp = [7, 8].map(pieces => saveWith({ day: 20, fitted: { 'lens-gear': { ...gear, pieces } } }))

    // 2. Do one thing: ask whether anybody has heard
    const foot = [0, 1].map(mornings => hasGotRound('washing-machine-foot')(mendedAgo('washing-machine-foot', mornings)))
    const light = lamp.map(hasGotRound('lens-gear'))

    // 3. Check: not on the day, and not before the light is lit
    expect(foot).toEqual([false, true])
    expect(light).toEqual([false, true])
  })

  it.each(waiting)('is what the $id in the $room waits for, after the $after', ({ room, id, after, says }) => {
    // 1. Set up: the part fitted today, and the same village the next morning
    const [today, tomorrow] = [0, 1].map(mornings => mendedAgo(after, mornings))

    // 2. Do one thing: press A on it both times
    const [first, second] = [today!, tomorrow!].map(save => reads(save, thing(room, id)))

    // 3. Check: the new words are there in the morning, and not a minute sooner
    expect(first).not.toBe(says.join(' '))
    expect(second).toBe(says.join(' '))
  })

  it('is what anybody has to sleep, sit, clean, copy or queue for', () => {
    // 1. Set up: the things that somebody else has to have been at
    const somebodys = ['flats devs-bed', 'flats wrens-bed', 'cafe window-seat', 'cafe tea-table', 'cafe corner-table', 'cottage jigsaw', 'cottage armchair', 'post-office postcards', 'post-office pile', 'works dominoes', 'works mug-rings', 'works coat-hooks', 'works drawing-board', 'works old-gear', 'works truck', 'lighthouse table', 'bathroom laundry', 'street noticeboard', 'street bus-stop', 'street telescope', 'street signpost', 'harbour notice', 'harbour sign', 'allotments onions', 'station ticket-office', 'station truck', 'observatory seat', 'observatory plate', 'dome cups']

    // 2. Do one thing: list what waits for the morning
    const waits = waiting.map(({ room, id }) => `${room} ${id}`)

    // 3. Check: all of them do
    expect(somebodys.filter(one => !waits.includes(one))).toEqual([])
  })

  it('puts out Pat’s tomatoes and the works deckchair overnight, and never under your feet', () => {
    // 1. Set up: each of them, and what it takes
    const turnsUp = [['street', 'tomatoes', 'vent-clips'], ['works', 'deckchair', 'skylight-catch']] as const

    // 2. Do one thing: look for them on the day and the next morning
    const found = turnsUp.map(([room, id, part]) => [0, 1].map(mornings => isThere(mendedAgo(part, mornings), thing(room, id))))

    // 3. Check: only in the morning
    expect(found).toEqual([[false, true], [false, true]])
  })

  it('is not needed for what Len did himself', () => {
    // 1. Set up: the lever fitted this minute, and his bell gone to the tram with it
    const save = mendedAgo('tram-lever', 0)

    // 2. Do one thing: look at his wall
    const words = reads(save, thing('cottage', 'tram-wall'))

    // 3. Check: he has been in for the bell, and nobody says at what o'clock
    expect(words).toContain('clean patch where the bell was')
    expect(words).not.toMatch(/morning|o’clock/)
  })
})

describe('dev’s lamp and flask', () => {
  it('turn up once he has asked to do nights, wherever your printers are by then', () => {
    // 1. Set up: enough printers, before he has said a word and after, with your work in the shop and moved on to the works
    const enough = printers(rules.helpers.devAtPrinters)
    const saves = (['shop', 'works-1'] as const).map(place => [[], ['dev-joins']].map(seen => saveWith({ place, open: everywhere, printers: enough, seen })))

    // 2. Do one thing: see which of the two is by the chair in the shop
    const found = saves.map(both => both.map(save => ['paint', 'flask'].filter(id => isThere(save, thing('shop', id)))))

    // 3. Check: the paint until then, and the flask after, in both
    expect(found).toEqual([[['paint'], ['flask']], [['paint'], ['flask']]])
  })
})

describe('the gear chalked on the floor of the works', () => {
  const save = saveWith({ place: 'works-2', open: everywhere, asked: ['lens-gear'], fitted: fitted('works-door-crank') })
  const from = { x: 32, y: 11 }
  const middle = { x: 31, y: 7 }

  it('can be tapped anywhere on it, and the tin of chalks is what you walk to', () => {
    // 1. Set up: Ida has chalked it out, and the four corners of the picture of it
    const corners = [{ x: 29, y: 5 }, { x: 34, y: 5 }, { x: 29, y: 9 }, { x: 34, y: 9 }]

    // 2. Do one thing: tap each corner, and the middle
    const walks = [...corners, middle].map(tapped => walkTo(rooms.works, save, from, tapped, []))

    // 3. Check: every tap ends beside the tin, and presses A
    expect(walks.map(({ then }) => then)).toEqual(['press', 'press', 'press', 'press', 'press'])
    expect(new Set(walks.map(({ path }) => JSON.stringify(path.at(-1)))).size).toBe(1)
  })

  it('is only floor until she has asked for the gear', () => {
    // 1. Set up: the same bay, before she has said a word about it
    const early = { ...save, asked: [] }

    // 2. Do one thing: tap the middle of the floor
    const walk = walkTo(rooms.works, early, from, middle, [])

    // 3. Check: you walk there, and press nothing
    expect(walk.path.at(-1)).toEqual(middle)
    expect(walk.then).toBeNull()
  })
})
