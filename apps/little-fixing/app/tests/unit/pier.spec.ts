import type { Save } from '@ld/little-fixing-core'
import type { Moment } from '@/world/places/types'
import { rooms, STALL_OPENS } from '@ld/little-fixing-core'
import { describe, expect, it } from 'vitest'
import { newGame } from '@/game/store'
import { poseOf } from '@/world/cracked'
import { places } from '@/world/places'

const SATURDAY = 6
const start: Save = { ...newGame(1).save, day: SATURDAY, minute: STALL_OPENS }
const withMended = (part: string, changes: Partial<Save> = {}): Save => ({ ...start, fitted: { [part]: { day: 1, plastic: 'PETG', pieces: 1 } }, ...changes })
/** Which picture something shows. */
function lookOf(room: keyof typeof places, name: string, save: Save, changes: Partial<Moment> = {}) {
  const sprite = places[room].sprites.find(candidate => candidate.name === name)!
  return sprite.now!({ save, now: 0, isCalm: false, lamps: 0, you: { x: 0, y: 0 }, ...changes })
}

describe('your stall on the pier', () => {
  it('is a bare table, then one with a card on it, then one with a cloth or whatever is in the box', () => {
    // 1. Set up: no pegs, a minute before it opens, open with nothing to sell, and open with a full box
    const stock = { 'cup-hooks': 2, 'radio-knob': 1 }
    const saves = [start, withMended('stall-pegs', { minute: STALL_OPENS - 1, stock }), withMended('stall-pegs'), withMended('stall-pegs', { stock })]

    // 2. Do one thing: look at the table each time
    const looks = saves.map(save => lookOf('pier', 'stall', save))

    // 3. Check: nothing is laid out early, and an empty box leaves an open table with no goods, which is the one with the cloth
    expect(looks).toEqual(['bare', 'saturdays', 'open', 'open/cup-hooks/radio-knob/cup-hooks'])
  })

  it('has one corner of its awning loose when a peg splits, and not all of it in a heap on top of Bex', () => {
    // 1. Set up: a Saturday evening with things to sell, before the pegs, with good ones, and with one that has split
    const good = withMended('stall-pegs', { stock: { 'cup-hooks': 2 } })
    const split: Save = { ...good, asked: ['stall-pegs'], fitted: { 'stall-pegs': { day: 1, plastic: 'PLA', pieces: 1 } } }

    // 2. Do one thing: look up at the awning, and then at the table
    const see = (name: string, save: Save) => poseOf(places.pier.sprites.find(sprite => sprite.name === name)!, { save, now: 0, isCalm: false, lamps: 0, you: { x: 0, y: 0 } })?.look
    const awnings = [start, good, split].map(save => see('awning', save))

    // 3. Check: it looks like neither of the others, and what is for sale is still there to see
    expect(awnings).toEqual(['down/0', 'up/0', 'loose/0'])
    expect(see('stall', split)).toBe(see('stall', good))
  })
})

describe('the claw in the arcade', () => {
  it('points until it has its finger, and then goes down for the bear and up again', () => {
    // 1. Set up: ten seconds, four times a second
    const moments = Array.from({ length: 40 }, (_, quarter) => quarter / 4)
    const watch = (save: Save, isCalm: boolean) => new Set(moments.map(now => lookOf('arcade', 'claw', save, { now, isCalm })))

    // 2. Do one thing: watch it broken, mended, and mended with nothing moving
    const [broken, mended, calm] = [watch(start, false), watch(withMended('claw-finger'), false), watch(withMended('claw-finger'), true)]

    // 3. Check: only the mended one does anything, and when it keeps still it is holding him up, which the broken one never does
    expect(broken).toEqual(new Set(['pointing']))
    expect(mended).toEqual(new Set(['thinking', 'closing', 'open']))
    expect(calm).toEqual(new Set(['thinking']))
  })
})

describe('what there is to count', () => {
  it('is as many dodgems as the queue says', () => {
    // 1. Set up: what somebody in the queue tells you about the cars that are not number seven
    const { use } = rooms.pier.things.find(({ id }) => id === 'queue')!
    const words = use.kind === 'look' ? use.says.join() : ''

    // 2. Do one thing: count them
    const others = places.pier.sprites.filter(({ name }) => name.startsWith('car-') && name !== 'car-seven').length

    // 3. Check: two and two
    expect(others).toBe(2)
    expect(words).toContain('two other cars')
  })

  it('is a basketful of towels until the shower is up, and then one', () => {
    // 1. Set up: the bathroom before the bracket and after it
    const saves = [start, withMended('shower-bracket')]

    // 2. Do one thing: look in the basket both times
    const looks = saves.map(save => lookOf('bathroom', 'laundry', save))

    // 3. Check: the picture changes when the words do
    expect(looks).toEqual(['full', 'towel'])
  })
})
