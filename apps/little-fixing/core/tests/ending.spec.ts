import type { RoomId, Save, Who } from '../src'
import { describe, expect, it } from 'vitest'
import { endingOver, guide, isFree, isLastTramWaiting, isThere, playScene, press, rooms, sceneIn, scenes, village, wantsYou, waysFrom, whereIs, whoIsIn } from '../src'
import * as told from '../src/story/told'
import { boxOf, everywhere, fitted, saveWith } from './save-with'

const others = village.parts.map(({ id }) => id).filter(id => id !== 'lens-gear')
/** Everything mended but the lens gear, which has this many of its eight pieces in. */
function nearly(pieces: number, more: Partial<Save> = {}): Save {
  return saveWith({
    day: 26,
    hasTicket: true,
    place: 'works-3',
    open: everywhere,
    fitted: { ...fitted(...others), 'lens-gear': { day: 26, plastic: 'Nylon', pieces } },
    seen: Array.from({ length: 8 }, (_, index) => `carry-${index + 1}`),
    ...more,
  })
}
const holding = { carrying: [{ part: 'lens-gear', plastic: 'Nylon' as const }] }

describe('the last piece of the lens gear', () => {
  it('has Len and Bex up there waiting for it, and none of the pieces before it does', () => {
    // 1. Set up: on the stairs with the seventh piece, with the eighth, and with both of them in a backpack
    const seventh = nearly(6, holding)
    const eighth = nearly(7, holding)
    const both = nearly(6, { carrying: [...holding.carrying, ...holding.carrying] })

    // 2. Do one thing: see who is in the lens room
    const there = [seventh, eighth, both].map(save => (['Len', 'Bex'] as const).filter(who => whereIs(village, save, who)?.room === 'lens-room'))

    // 3. Check: nobody, then the two of them, before you are up there
    expect(there).toEqual([[], ['Len', 'Bex'], ['Len', 'Bex']])
  })
})

describe('the light', () => {
  it('waits until dark before it turns, and never turns the clock back', () => {
    // 1. Set up: the last piece just in, at two in the afternoon in May and in November, and at half past eleven at night
    const times = [{ day: 5, minute: 14 * 60 }, { day: 45, minute: 14 * 60 }, { day: 45, minute: 23 * 60 + 30 }]

    // 2. Do one thing: play the scene at each
    const after = times.map((time) => {
      const save = nearly(8, time)
      return playScene(village, save, sceneIn(village, save, 'lens-room')!)
    })

    // 3. Check: half past nine in May, half past five in November, and still half past eleven, on the same day, and then the lens turns
    expect(after.map(({ save }) => [save.day, save.minute])).toEqual([[5, 21 * 60 + 30], [45, 17 * 60 + 30], [45, 23 * 60 + 30]])
    expect(after.map(({ then }) => then)).toEqual([{ kind: 'ending' }, { kind: 'ending' }, { kind: 'ending' }])
  })

  it('only counts as seen once it is over, so it can come round again', () => {
    // 1. Set up: the scene has started
    const before = nearly(8, { minute: 22 * 60 })
    const started = playScene(village, before, sceneIn(village, before, 'lens-room')!).save

    // 2. Do one thing: see it to the end
    const over = endingOver(started)

    // 3. Check: due until then, and never after
    expect([started, over].map(save => sceneIn(village, save, 'lens-room')?.id ?? null)).toEqual(['the-light', null])
    expect([started, over].map(save => isLastTramWaiting(village, save))).toEqual([false, true])
  })

  it('will not let you sleep through the last tram', () => {
    // 1. Set up: beside your bed after the light, and again once you have ridden home
    const bed = { thing: rooms.bedroom.things.find(({ id }) => id === 'bed')! }
    const night = nearly(8, { seen: ['the-light'], minute: 22 * 60 })
    const after = { ...night, seen: [...night.seen, 'last-tram'] }

    // 2. Do one thing: press A at it, both times
    const [early, late] = [night, after].map(save => press(village, save, bed, 0))

    // 3. Check: told where everybody is, and then bedtime as usual
    expect(early).toEqual({ save: night, says: told.tramFirst })
    expect(late!.then).toEqual({ kind: 'bedtime' })
  })

  it('is all the line at the bottom talks about, then the tram, then bed, whatever there is to print or post', () => {
    // 1. Set up: the last piece just in, with a box to print, one finished and one in your hands
    const parcel = (id: string) => ({ part: 'gate-handle', plastic: 'ASA' as const, for: id })
    const busy = { minute: 22 * 60, boxes: [boxOf('box-1', ['gate-handle'])], shelf: [parcel('box-2')], carrying: [parcel('box-3')] }
    const seen = [[], ['the-light'], ['the-light', 'last-tram']]

    // 2. Do one thing: ask what is next as the night goes on
    const next = seen.map((ids) => {
      const save = nearly(8, busy)
      return guide(village, { ...save, seen: [...save.seen, ...ids] })
    })

    // 3. Check: nothing about parcels or boxes
    expect(next).toEqual([
      { words: 'Wait for the light', to: { who: 'Len' } },
      { words: 'The last tram’s waiting', to: { room: 'harbour', thing: 'tram-stop' } },
      { words: 'Bed, whenever you like', to: { room: 'bedroom', thing: 'bed' } },
    ])
  })

  it('gets you home on the last tram in time for bed, however early it was dark', () => {
    // 1. Set up: the light round at half past five one November, and at eleven one night
    const nights = [17 * 60 + 30, 23 * 60].map(minute => nearly(8, { day: 45, minute, seen: ['the-light'] }))
    const saves = nights.map(save => ({ ...save, fitted: { ...save.fitted, 'lens-gear': { day: 45, plastic: 'Nylon' as const, pieces: 8 } } }))

    // 2. Do one thing: ride it, both times
    const after = saves.map(save => playScene(village, save, sceneIn(village, save, 'tram')!).save)

    // 3. Check: half past nine, when the bed will have you, and never earlier than it was
    expect(after.map(({ minute }) => minute)).toEqual([21 * 60 + 30, 23 * 60])
  })

  it('sends you to the last tram that night, and lets you get on with things the next day', () => {
    // 1. Set up: the light has turned
    const night = nearly(8, { seen: ['the-light'], minute: 22 * 60 })

    // 2. Do one thing: ask what is next, then ride, then sleep
    const words = [night, { ...night, seen: [...night.seen, 'last-tram'] }, { ...night, day: 27 }].map(save => guide(village, save).words)

    // 3. Check: the tram, and only that once
    expect(words[0]).toBe('The last tram’s waiting')
    expect(words.slice(1)).not.toContain('The last tram’s waiting')
  })
})

describe('the night of the light', () => {
  const onTheTram = scenes.find(({ id }) => id === 'last-tram')!.cast!
  // Nobody has heard anything else out, so there is every reason to be somewhere else.
  const waiting = nearly(8, { seen: ['the-light'] })
  const ridden = { ...waiting, seen: ['the-light', 'last-tram'] }
  const late = [21.5, 22, 23, 24, 24.9].map(hour => hour * 60)
  /** Every room you could walk into and find them, at any hour of the night. */
  const seenIn = (save: Save, who: Who, hours = late) => (Object.keys(rooms) as RoomId[]).filter(room => hours.some(minute => whoIsIn(village, { ...save, minute }, room).some(person => person.who === who)))

  it('has everybody who is on the last tram on it, and nowhere else', () => {
    // 1. Set up: coming down from the light, with the tram waiting, from as early as it is dark in November
    const hours = [17.5 * 60, 19 * 60, ...late]

    // 2. Do one thing: look for each of them in every room
    const found = onTheTram.map(who => seenIn(waiting, who, hours))

    // 3. Check: only the tram
    expect(found).toEqual(onTheTram.map(() => ['tram']))
  })

  it('has none of them with something else to tell you until the morning', () => {
    // 1. Set up: Bex and Wren both help you now, and have not had the chance to say so
    const saves = [waiting, ridden, { ...ridden, day: ridden.day + 1 }]

    // 2. Do one thing: look for a bubble over anybody who is on the tram, before it, after it and the next day
    const bubbles = saves.map(save => wantsYou(village, save).filter(who => onTheTram.includes(who)))

    // 3. Check: none that night
    expect(bubbles.slice(0, 2)).toEqual([[], []])
    expect(bubbles[2]).toEqual(expect.arrayContaining(['Bex', 'Wren']))
  })

  it('has them go home to bed after it, except the ones who live with you and the one who drives', () => {
    // 1. Set up: you have ridden it, and it is still the same night

    // 2. Do one thing: look for each of them again, and then the next evening
    const [tonight, tomorrow] = [ridden, { ...ridden, day: ridden.day + 1 }].map(save => Object.fromEntries(onTheTram.map(who => [who, seenIn(save, who)])))

    // 3. Check: three about, five in bed, and every one of them somewhere the day after
    expect(tonight).toEqual({ Len: ['street'], Bex: ['kitchen'], Ida: ['kitchen'], Pat: [], Wren: [], Olwen: [], Noor: [], Arthur: [] })
    expect(Object.entries(tomorrow!).filter(([, places]) => places.length === 0)).toEqual([])
  })

  it('has Bex come home with you on a Saturday too, and not go back to the stall', () => {
    // 1. Set up: the light turned on a Saturday evening, you have ridden the last tram, and the stall has its pegs
    const saturday = nearly(8, { day: 27, seen: ['the-light', 'last-tram'] })
    const save = { ...saturday, fitted: { ...saturday.fitted, 'lens-gear': { ...saturday.fitted['lens-gear']!, day: 27 } } }

    // 2. Do one thing: look for her all night
    const found = seenIn(save, 'Bex')

    // 3. Check: only by the kettle
    expect(found).toEqual(['kitchen'])
  })

  it('has Mags and the red boat out at sea until the morning', () => {
    // 1. Set up: the last piece in but the light not yet seen, then the night of it, and then the next day
    const catchOfHers = rooms.harbour.things.find(({ id }) => id === 'hatch-catch')!
    const times = [nearly(8), waiting, ridden, { ...ridden, day: ridden.day + 1 }]

    // 2. Do one thing: look for her, and for her boat
    const found = times.map(save => [seenIn(save, 'Mags').length > 0, isThere(save, catchOfHers)])

    // 3. Check: both gone, and only for the one night
    expect(found).toEqual([[true, true], [false, false], [false, false], [true, true]])
  })

  it('keeps the red boat in if she is waiting for a new catch', () => {
    // 1. Set up: the same night, with the first one split and asked for again
    const split = { ...ridden, asked: ['hatch-catch'] }

    // 2. Do one thing: look for her, and for the catch
    const found = [seenIn(split, 'Mags').length > 0, isThere(split, rooms.harbour.things.find(({ id }) => id === 'hatch-catch')!)]

    // 3. Check: there is still somewhere to put it
    expect(found).toEqual([true, true])
  })
})

describe('the morning after the light', () => {
  const step = rooms.garden.things.find(({ id }) => id === 'on-the-step')!
  const morning = nearly(8, { day: 27, minute: 8 * 60, seen: ['the-light', 'last-tram', 'morning-after'] })

  it('has somebody on the step, as Bex says, until noon of that one day', () => {
    // 1. Set up: that night, the morning, one minute before noon, noon, and the morning after that
    const times = [{ day: 26 }, {}, { minute: 12 * 60 - 1 }, { minute: 12 * 60 }, { day: 28 }].map(more => ({ ...morning, ...more }))

    // 2. Do one thing: look at the front step each time
    const found = times.map(save => isThere(save, step))

    // 3. Check: only that morning
    expect(found).toEqual([false, true, true, false, false])
  })

  it('has them wait for the last of the eight pieces, like everybody else', () => {
    // 1. Set up: a morning when seven of them went in the day before
    const seven = { ...nearly(7), day: 27, minute: 8 * 60 }

    // 2. Do one thing: look at the step
    const isAnybody = isThere(seven, step)

    // 3. Check: nobody yet
    expect(isAnybody).toBe(false)
  })

  it('leaves you a way out past them, and has them say it is no hurry', () => {
    // 1. Set up: just out of the front door
    const { garden } = rooms
    const { to } = waysFrom(garden, tile => isFree(garden, morning, tile, []), garden.entrances['from-kitchen']!.at)

    // 2. Do one thing: say hello, and look for a way to the gate
    const { save, says } = press(village, morning, { thing: step }, 0)

    // 3. Check: the bracket, nothing asked of you, and the path clear
    expect(says.map(({ words }) => words).join(' ')).toMatch(/shelf bracket.*No hurry/)
    expect(save).toBe(morning)
    expect(to({ x: 13, y: 11 })).not.toBeNull()
  })
})
