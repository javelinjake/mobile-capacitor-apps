import type { Target } from '../src/places/looking'
import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { isThere } from '../src/places/looking'
import { ROOM_OF } from '../src/places/people'
import { rooms } from '../src/places/rooms'
import { guide, thingOf } from '../src/play/guide'
import { labelFor, press } from '../src/play/press'
import { sleepsInUntil } from '../src/play/sleeping-in'
import { wake } from '../src/play/waking'
import { DAYS_IN_A_MONTH } from '../src/rules/calendar'
import { sleep } from '../src/rules/day'
import { allHeard, houseParts, newsAtHome, waitingAtHome } from '../src/rules/house'
import { asksToday, canFind } from '../src/rules/jobs'
import { village } from '../src/rules/village'
import { weatherOn } from '../src/rules/weather'
import { heardAtHome, houseParts as houseWords } from '../src/story/parts/house'
import { scenes } from '../src/story/scenes'
import { everywhere, fitted, questsOver, saveWith } from './save-with'

const PARTS = houseParts(village)
const IDS = PARTS.map(({ id }) => id)
const broken = (id: string): Target => ({ thing: rooms[ROOM_OF[id]!].things.find(thing => thing.id === thingOf(id))! })
/** Everything else mended and heard, so the house is all there is. */
function quiet(day: number, changes: Partial<Save> = {}) {
  return saveWith({
    day,
    open: everywhere,
    hasTicket: true,
    place: 'works-1',
    quests: questsOver,
    lastFitted: { Ida: day },
    fitted: fitted(...village.parts.map(({ id }) => id).filter(id => id !== 'lens-gear')),
    seen: scenes.map(({ id }) => id),
    ...changes,
  })
}

describe('the rest of your house', () => {
  it('goes wrong one thing at a time all year, two of them in May', () => {
    // 1. Set up: the eight of them
    // 2. Do one thing: read the day each goes wrong
    const days = PARTS.map(({ from }) => from!)

    // 3. Check: in order, never two on a day, two in the free month, and a mix of plastics and of what they ask for
    expect(PARTS).toHaveLength(8)
    expect(days).toEqual([...new Set(days)].toSorted((one, other) => one - other))
    expect(days.filter(day => day <= DAYS_IN_A_MONTH)).toHaveLength(2)
    expect(new Set(PARTS.map(({ plastic }) => plastic)).size).toBe(5)
    expect(new Set(PARTS.flatMap(({ skills = [] }) => skills))).toEqual(new Set(['layer', 'fit', 'way', 'gears', 'shape']))
  })

  it('is never asked for by anybody', () => {
    // 1. Set up: a morning a month in every month of the year, with everybody else happy
    const days = Array.from({ length: 12 }, (_, index) => index * 7 + 3)

    // 2. Do one thing: see who asks for what
    const asked = days.flatMap(day => asksToday(village, quiet(day)).map(({ id }) => id))

    // 3. Check: nobody mentions one
    expect(asked.filter(id => IDS.includes(id))).toEqual([])
  })

  it('looks as it always did until its day, and after that you can look at it and it goes in the notebook', () => {
    // 1. Set up: the day before each of them, and the day
    const pairs = PARTS.map(({ id, from }) => ({ id, before: quiet(from! - 1), on: quiet(from!) }))

    // 2. Do one thing: look for each, and press A on the day
    const there = pairs.map(({ id, before, on }) => [before, on].map(save => isThere(save, (broken(id) as { thing: never }).thing)))
    const pressed = pairs.map(({ id, on }) => press(village, on, broken(id), 0).save.asked)

    // 3. Check: not there, and there, and then it is in the notebook
    expect(there).toEqual(PARTS.map(() => [false, true]))
    expect(pressed).toEqual(IDS.map(id => [id]))
    expect(labelFor(village, pairs[0]!.on, broken('kettle-lid-knob'))).toBe('Look at the kettle')
  })

  it('waits until the gate opens, so nothing is in the way of the first morning', () => {
    // 1. Set up: day three with the gate still shut, and with the handle on
    const saves = [saveWith({ day: 3 }), saveWith({ day: 3, fitted: fitted('gate-handle') })]

    // 2. Do one thing: see whether you could take on the kettle
    const can = saves.map(save => canFind(village, save, 'kettle-lid-knob'))

    // 3. Check: only once you have been out
    expect(can).toEqual([false, true])
  })
})

describe('hearing it', () => {
  it('is one line as you wake up, one to a morning, never twice, and not on a morning that is full already', () => {
    // 1. Set up: the night before the curtain comes down, with the kettle not heard yet either
    const evening = quiet(4, { minute: 21 * 60 })

    // 2. Do one thing: wake up four times. The second is Mending Morning, and the first with a stall in it as well
    const first = wake(village, evening, sleep(village, evening), 'slept')
    const second = wake(village, first.save, sleep(village, { ...first.save, minute: 21 * 60 }), 'slept')
    const third = wake(village, second.save, sleep(village, { ...second.save, minute: 21 * 60 }), 'slept')
    const fourth = wake(village, third.save, sleep(village, { ...third.save, minute: 21 * 60 }), 'slept')
    const heard = [first, second, third, fourth].map(({ says }) => says.filter(({ words }) => Object.values(heardAtHome).some(lines => lines[0]!.words === words)).map(({ words }) => words))

    // 3. Check: the kettle, then nothing until there is room for it, then the curtain, and then nothing
    expect(second.says).toHaveLength(3)
    expect(heard).toEqual([[heardAtHome['kettle-lid-knob']![0]!.words], [], [heardAtHome['curtain-rail-end']![0]!.words], []])
  })

  it('keeps until the next morning when something of yours has cracked in the night', () => {
    // 1. Set up: the day before the kettle goes, and a PLA gate handle that has cracked since you went to bed
    const { from, id } = PARTS[0]!
    const evening = quiet(from! - 1, { seen: [...scenes.map(scene => scene.id), 'first-crack'] })
    const inPla: Save['fitted'] = { ...evening.fitted, 'gate-handle': { day: 1, plastic: 'PLA', pieces: 1 } }
    const morning: Save = { ...evening, day: from!, minute: 420, fitted: inPla, asked: ['gate-handle'] }

    // 2. Do one thing: wake up that morning, and the one after
    const first = wake(village, evening, morning, 'slept')
    const second = wake(village, first.save, { ...first.save, day: from! + 1 }, 'slept')

    // 3. Check: one thing going wrong at a time
    expect([first, second].map(({ says }) => says.some(({ words }) => words === heardAtHome[id]![0]!.words))).toEqual([false, true])
  })

  it('keeps until the next morning when somebody is in your room with something to say', () => {
    // 1. Set up: the night before the curtain comes down, with the shelf up and Bex waiting to show you it, and the same with that heard
    const seen = [...quiet(4).seen, 'heard-kettle-lid-knob']
    const evenings = [seen.filter(id => id !== 'reward-home-shelf'), seen].map(heard => quiet(4, { minute: 21 * 60, rewards: ['home-shelf'], seen: heard }))

    // 2. Do one thing: wake up
    const heard = evenings.map(evening => wake(village, evening, sleep(village, evening), 'slept').save.seen.includes('heard-curtain-rail-end'))

    // 3. Check: Bex first, and the curtain another day
    expect(heard).toEqual([false, true])
  })

  it('has words for all eight, each its own', () => {
    // 1. Set up: the eight
    // 2. Do one thing: read what you would hear
    const heard = IDS.map(id => heardAtHome[id]?.map(({ words }) => words).join(' '))

    // 3. Check: something for each
    expect(heard.every(words => words !== undefined && words.length > 20)).toBe(true)
    expect(new Set(heard).size).toBe(8)
  })

  it('gets you up on the morning it happens, and lets you lie in once you have heard it', () => {
    // 1. Set up: two mornings before the door stop goes, with everything earlier heard and mended
    const before = quiet(10, { fitted: { ...quiet(10).fitted, ...fitted('kettle-lid-knob', 'curtain-rail-end') } })
    const heard = { ...before, seen: [...before.seen, ...allHeard(village)] }

    // 2. Do one thing: see how far the bed would go for each
    const [until, longer] = [before, heard].map(save => sleepsInUntil(village, save))

    // 3. Check: the twelfth, which is the day it bangs, and further for somebody who knows
    expect(newsAtHome(village, { ...before, day: 12 })).toBe('door-stop')
    expect(until).toBe(12)
    expect(longer).toBeGreaterThan(12)
  })

  it('is somewhere to go on a day when nobody needs anything, once you have heard it', () => {
    // 1. Set up: an empty day in June with the curtain down: not heard yet, heard, and up again
    const day = 8
    const mended = { ...quiet(day).fitted, ...fitted('kettle-lid-knob') }
    const heard = quiet(day, { fitted: mended, seen: [...quiet(day).seen, ...allHeard(village)] })
    const up = { ...heard, fitted: { ...mended, ...fitted('curtain-rail-end') } }

    // 2. Do one thing: ask what is next
    const next = [heard, up].map(save => guide(village, save).words)

    // 3. Check: the curtain, and then the bed again
    expect(waitingAtHome(village, quiet(day, { fitted: mended }))).toBeNull()
    expect(next[0]).toBe(`Have a look at ${houseWords['curtain-rail-end']!.thing}, ${houseWords['curtain-rail-end']!.where}`)
    expect(next[1]).not.toContain('curtain')
  })
})

describe('the cat, once it has a flap that swings', () => {
  const rainy = Array.from({ length: 84 }, (_, index) => index + 1).find(day => weatherOn({ seed: 1, day }) === 'rain')!
  const dry = Array.from({ length: 84 }, (_, index) => index + 1).find(day => day > 31 && weatherOn({ seed: 1, day }) === 'dry')!
  const isAt = (save: Save) => (['garden', 'bedroom'] as const).filter(room => rooms[room].things.some(thing => thing.id.endsWith('cat') && thing.use.kind === 'look' && isThere(save, thing)))

  it('never comes in before there is one', () => {
    // 1. Set up: wet days and dry ones, late and early, with the flap still hanging off
    const saves = [rainy, dry].flatMap(day => [8, 13, 22].map(hour => saveWith({ day, minute: hour * 60 })))

    // 2. Do one thing: see where it is
    const where = saves.map(isAt)

    // 3. Check: out at the front, where it always was
    expect(where).toEqual(saves.map(() => ['garden']))
  })

  it('has the end of your bed at night and in the rain, the garden on a dry day, and is never in both', () => {
    // 1. Set up: the hinge is in, on a dry day and a wet one
    const at = (day: number, hour: number) => saveWith({ day, minute: hour * 60, fitted: fitted('gate-handle', 'cat-flap-hinge') })

    // 2. Do one thing: see where it is first thing, at one o’clock and at night
    const where = [dry, rainy].map(day => [8, 13, 22].map(hour => isAt(at(day, hour))))

    // 3. Check: one cat, in one place, and it does not care for rain
    expect(where).toEqual([[['bedroom'], ['garden'], ['bedroom']], [['bedroom'], ['bedroom'], ['bedroom']]])
  })

  it('is shut out again when the flap cracks, and is back in once there is a new one', () => {
    // 1. Set up: a wet night with a hinge that has just gone in, with a PLA one that has cracked, and with the right one after that
    const wrong = { 'gate-handle': { day: 1, plastic: 'ASA', pieces: 1 }, 'cat-flap-hinge': { day: 1, plastic: 'PLA', pieces: 1 } } as const
    const night = (changes: Partial<Save>) => saveWith({ day: rainy, minute: 22 * 60, carrying: [], ...changes })
    const saves = [night({ fitted: wrong }), night({ fitted: wrong, asked: ['cat-flap-hinge'] }), night({ fitted: fitted('gate-handle', 'cat-flap-hinge') })]

    // 2. Do one thing: look for the cat
    const where = saves.map(isAt)

    // 3. Check: on the bed, out at the front in the rain, and on the bed
    expect(where).toEqual([['bedroom'], ['garden'], ['bedroom']])
  })
})

describe('your airing cupboard', () => {
  it('is still in its box in May, has a towel in it from June, and has your filament in it once the house has given you that', () => {
    // 1. Set up: the last day of May, the first of June, and the same day with the reward
    const [may, june] = [quiet(DAYS_IN_A_MONTH, { rewards: [] }), quiet(DAYS_IN_A_MONTH + 1, { rewards: [] })]
    const saves = [may, june, { ...june, rewards: ['airing-cupboard'] }]

    // 2. Do one thing: see what there is to look at where it goes
    const there = saves.map(save => rooms.bathroom.things.filter(thing => ['airing-cupboard', 'dry-filament'].includes(thing.id) && isThere(save, thing)).map(({ id }) => id))

    // 3. Check: nothing, the cupboard, and the cupboard with something in it
    expect(there).toEqual([[], ['airing-cupboard'], ['dry-filament']])
  })
})
