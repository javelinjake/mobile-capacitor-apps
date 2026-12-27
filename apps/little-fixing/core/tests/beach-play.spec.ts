import type { Save, Thing } from '../src'
import { describe, expect, it } from 'vitest'
import { afterWinding, atTheTubs, doorTowards, finds, fit, guide, lyingAt, lyingOn, onTheBelt, PARTY_ASKED, pickedUpFrom, press, questsIn, repairsOf, rooms, scenes, sceneWith, sleepsInUntil, whereIs, windBeach } from '../src'
import { allHeard } from '../src/rules/house'
import { village } from '../src/rules/village'
import { idle } from '../src/story/people'
import { everywhere, fitted, kerbOver, questsOver, saveWith } from './save-with'

const open = saveWith({ day: 9, hasTicket: true, open: everywhere })
const withBits = (bits: number): Save => ({ ...open, beach: { day: 8, taken: [], bits } })
const spotWith = (save: Save, what: 'bit' | 'find') => Array.from({ length: 14 }, (_, spot) => spot).find(spot => what in (lyingAt(save, 'tideline', spot) ?? {}))
const washedUp = (spot: number) => ({ kind: 'washed-up', beach: 'tideline', spot }) as const
const words = (says: readonly { words: string }[]) => says.map(line => line.words).join(' ')

describe('the way to the beach', () => {
  it('is shut by the tide until the fifth day, and then open and free', () => {
    // 1. Set up: the evening of the fourth day, and the next morning, with no money at all
    const days = [4, 5].map(day => saveWith({ day, cash: 0, open: ['home', 'street'] }))

    // 2. Do one thing: look for a way down from the high street
    const ways = days.map(save => doorTowards(save, 'street', 'tideline'))

    // 3. Check: none, and then the one along the sand
    expect(ways.map(door => door?.name ?? null)).toEqual([null, 'The beach'])
  })

  it('goes round to the harbour once that is open, and never becomes the way anybody sends you', () => {
    // 1. Set up: a village with the harbour open, and one without
    const [shut, both] = [saveWith({ day: 9, open: ['home', 'street'] }), open]

    // 2. Do one thing: find the way from the beach to the harbour, and from the high street
    const fromTheBeach = [shut, both].map(save => doorTowards(save, 'tideline', 'harbour')?.to.room ?? null)
    const fromTheStreet = doorTowards(both, 'street', 'harbour')?.to.room

    // 3. Check: only once it is open, and the road is still the road
    expect(fromTheBeach).toEqual([null, 'harbour'])
    expect(fromTheStreet).toBe('harbour')
  })

  it('goes no further out until Mags takes you, which is what the harbour gives you for helping it', () => {
    // 1. Set up: everything open, with a present from somewhere else, and with the harbour’s
    const saves = [{ ...open, rewards: ['shelf'] }, { ...open, rewards: ['shelf', 'harbour'] }]

    // 2. Do one thing: try the dinghy
    const boats = saves.map(save => doorTowards(save, 'tideline', 'sandbank'))

    // 3. Check: tied up, and then not
    expect(boats.map(door => door?.name ?? null)).toEqual([null, 'Mags’s dinghy'])
  })

  it('opens the moment the last thing at the harbour is put right, and Mags tells you where the boat is', () => {
    // 1. Set up: the whole harbour done but its last repair, side quests and all, with that one in your hand
    const last = repairsOf(village, 'harbour').at(-1)!
    const makes = questsIn(village, 'harbour').flatMap(({ steps }) => steps.flatMap(step => step.kind === 'make' ? [step.part] : []))
    const done = [...repairsOf(village, 'harbour').map(({ id }) => id), ...makes].filter(id => id !== last.id)
    const before: Save = { ...open, day: 60, fitted: fitted(...done), quests: questsOver, asked: [last.id], measured: [last.id], carrying: [{ part: last.id, plastic: last.plastic }], seen: scenes.map(({ id }) => id).filter(id => id !== 'reward-harbour') }

    // 2. Do one thing: fit it
    const after = fit(village, before, last.id, 0)

    // 3. Check: tied up, and then a way out there on the same minute, with Mags in the harbour to say so and to say where
    expect([before, after].map(save => doorTowards(save, 'tideline', 'sandbank')?.name ?? null)).toEqual([null, 'Mags’s dinghy'])
    expect(whereIs(village, after, 'Mags')?.room).toBe('harbour')
    expect(words(sceneWith(village, after, 'Mags')!.says)).toMatch(/sandbank.*little boat’s on the beach/)
    expect(sceneWith(village, before, 'Mags')?.id).not.toBe('reward-harbour')
  })

  it('stays where it is while Mags is at your party, or out past the light on the night it comes back', () => {
    // 1. Set up: the harbour’s present, on an ordinary evening, in the middle of the housewarming, and on the night of the light
    const ready: Save = { ...open, day: 58, minute: 19 * 60, rewards: ['harbour', 'housewarming'] }
    const saves = [ready, { ...ready, seen: [PARTY_ASKED] }, { ...ready, seen: ['the-light'], fitted: { 'lens-gear': { day: 58, plastic: 'PETG' as const, pieces: 8 } } }]

    // 2. Do one thing: go up to the dinghy each time
    const boat = rooms.tideline.doors.find(({ to }) => to.room === 'sandbank')!
    const shut = saves.map(save => boat.shut!(save))

    // 3. Check: it goes, and then you are told where she is, and that it is only until the morning
    expect(shut[0]).toBeNull()
    expect(shut.slice(1).map(why => why && 'says' in why ? why.says.join(' ') : '')).toEqual([expect.stringMatching(/round at yours.*in the morning/), expect.stringMatching(/past the light.*in the morning/)])
  })
})

describe('the beach and the rest of the day', () => {
  it('is never a reason to be got out of bed', () => {
    // 1. Set up: a Monday when nobody needs anything until Thursday, and nobody has a side quest and nothing at home has gone bang, with things all along the beach
    const mended = village.parts.map(({ id }) => id).filter(id => id !== 'lens-gear' && id !== 'queue-post-tops')
    const save = { ...open, day: 8, place: 'works-1' as const, fitted: fitted(...mended), seen: [...scenes.filter(({ asks }) => !asks).map(({ id }) => id), ...allHeard(village)], quests: questsOver, apart: kerbOver }

    // 2. Do one thing: ask the bed, and whoever keeps the line along the bottom
    const until = sleepsInUntil(village, save)
    const line = guide(village, save).words

    // 3. Check: the beach is not empty, and the bed still offers to sleep in until Thursday, and nobody mentions sand
    expect(lyingOn(save, 'tideline').length).toBeGreaterThan(0)
    expect(until).toBe(11)
    expect(line).not.toMatch(/beach|tide/i)
  })

  it('is mentioned by one person, in May, until you have been', () => {
    // 1. Set up: Pat, or whoever it is, on the fourth and fifth of May, after a walk on the beach, and in June
    const says = Object.values(idle).flat().filter(line => /tide’s gone right out/.test(line.says))
    const saves = [saveWith({ day: 4 }), saveWith({ day: 5 }), saveWith({ day: 6, beach: { day: 5, taken: [], bits: 1 } }), saveWith({ day: 8 })]

    // 2. Do one thing: ask whether it can be said on each
    const said = saves.map(save => says[0]!.when!(village, save))

    // 3. Check: one line, on the fifth, and never again once you have picked something up
    expect(says).toHaveLength(1)
    expect(said).toEqual([false, true, false, false])
  })
})

describe('picking something up', () => {
  it('says what a bit is for the first time, and nothing after that', () => {
    // 1. Set up: somebody who has never been
    const save = open
    const spot = spotWith(save, 'bit')!

    // 2. Do one thing: pick one up, and then another the next day
    const first = pickedUpFrom(save, washedUp(spot))
    const tomorrow = { ...first.save, day: 10 }
    const second = pickedUpFrom(tomorrow, washedUp(spotWith(tomorrow, 'bit')!))

    // 3. Check: a line, and then only a bit
    expect(words(first.says)).toMatch(/goes in your bag/)
    expect(second.says).toEqual([])
    expect(second.save.beach.bits).toBe(2)
  })

  it('says so when that makes ten and who has a use for them, and is shorter about it once you have been', () => {
    // 1. Set up: nine in your bag, with the harbour open, with it shut, and with some sorted already
    const bags = [
      { ...withBits(9), seen: ['first-bit'] },
      { ...withBits(9), open: ['home', 'street'] as Save['open'], seen: ['first-bit'] },
      { ...withBits(9), seen: ['first-bit', 'first-sort'] },
    ]

    // 2. Do one thing: pick up one more, and then one after that
    const after = bags.map(save => pickedUpFrom(save, washedUp(spotWith(save, 'bit')!)))
    const said = after.map(({ says }) => words(says))
    const next = after.map(({ save }) => pickedUpFrom(save, washedUp(spotWith(save, 'bit')!)).says)

    // 3. Check: Dov’s every time, that they will keep until you can get there, and the third is the shortest
    expect(said.every(line => line.includes('Dov'))).toBe(true)
    expect(said[1]).toMatch(/They’ll keep/)
    expect(said[2]!.length).toBeLessThan(Math.min(said[0]!.length, said[1]!.length))
    // Eleven is not news.
    expect(next).toEqual([[], [], []])
  })

  it('tells you what a find is, and has less to say about the second of the same', () => {
    // 1. Set up: a morning with a find, and the same one with that find already in your pocket
    const day = Array.from({ length: 7 }, (_, index) => index + 8).find(one => spotWith({ ...open, day: one }, 'find') !== undefined)!
    const save = { ...open, day }
    const spot = spotWith(save, 'find')!
    const first = pickedUpFrom(save, washedUp(spot))
    const id = Object.keys(first.save.finds)[0]!

    const everyFind = Object.fromEntries(finds.map(find => [find.id, find.id === id ? 1 : 2]))

    // 2. Do one thing: pick up the same one, once every other has turned up twice
    const again = pickedUpFrom({ ...save, seen: first.save.seen, finds: everyFind }, washedUp(spot))

    // 3. Check: its line and where the page is, and then only that there are two
    expect(words(first.says)).toMatch(/Finds/)
    expect(words(again.says)).toMatch(/That makes 2/)
  })

  it('is one press of A on whatever is lying there, and the label says what you can see', () => {
    // 1. Set up: the first bit on the sand this morning
    const spot = spotWith(open, 'bit')!
    const thing: Thing = rooms.tideline.things.find(({ id }) => id === `tide-${spot}`)!

    // 2. Do one thing: press A on it
    const after = press(village, open, { thing }, 0, [])

    // 3. Check: it is in your bag, and it is not there to press any more
    expect(after.save.beach.bits).toBe(1)
    expect(thing.when!(open)).toBe(true)
    expect(thing.when!(after.save)).toBe(false)
  })
})

describe('dov’s tubs', () => {
  it('open the belt with ten bits, and say how many you have with fewer', () => {
    // 1. Set up: four bits, and ten
    const bags = [withBits(4), withBits(10)]

    // 2. Do one thing: press A at the tubs
    const [few, enough] = bags.map(save => atTheTubs(save, []))

    // 3. Check: a count, and then the page
    expect(words(few!.says)).toMatch(/You’ve got 4/)
    expect(few!.then).toBeUndefined()
    expect(enough!.then).toEqual({ kind: 'sorting' })
  })

  it('give you your own filament, and say what it is for the first time only', () => {
    // 1. Set up: twenty bits, both tens put in the right tubs, in your first week, and the same village once it has a stall
    const save = { ...withBits(20), day: 5 }
    const withStall = { ...save, fitted: fitted('stall-pegs') }
    const right = (at: Save) => onTheBelt(at).map(({ tub }) => tub)

    // 2. Do one thing: wind one ten, and then the other
    const first = afterWinding(windBeach(save, right(save)))
    const second = afterWinding(windBeach(first.save, right(first.save)))
    const selling = afterWinding(windBeach(withStall, right(withStall)))

    // 3. Check: six prints in all, one line about them, and a different one for somebody who can use them tonight
    expect(words(first.says)).toMatch(/until you’ve got a stall/)
    expect(words(selling.says)).toMatch(/The next time you print/)
    expect(second.save.finishes.beach).toBe(6)
    expect([first.says.length, second.says.length]).toEqual([1, 0])
    expect(windBeach(second.save, right(save))).toBe(second.save)
  })
})
