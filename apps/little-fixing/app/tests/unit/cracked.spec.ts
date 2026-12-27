import type { RoomId, Save } from '@ld/little-fixing-core'
import type { Place } from '@/world/places/types'
import { everyPart, FOR_THE_SKERRY, hasCracked, isFromAway, isTakenAway, rooms, village } from '@ld/little-fixing-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { newGame } from '@/game/store'
import { paintMark } from '@/world/art/showing'
import { onto, poseOf, seenBy, wearOf } from '@/world/cracked'
import { places } from '@/world/places'
import { standInCanvas } from './canvas'
import { questsAnswered } from './side-quests'

const everyPlace = Object.entries(places) as [RoomId, Place][]
/** Less the one Merrin took home, which nobody here ever sees again. */
/** Whatever goes in somewhere you can go and look at it. What comes in a letter goes back in the post. */
const parts = everyPart(village).map(({ id }) => id).filter(id => id !== FOR_THE_SKERRY && !isFromAway(id))

const start = newGame(1).save
/** A Saturday with everything mended, everything owned, everybody about and both printers busy. */
const mended: Save = {
  ...start,
  day: 41,
  minute: 13 * 60,
  hasTicket: true,
  place: 'works-3',
  printers: ['first', 'second'].map(id => ({ ...start.printers[0]!, id, job: { part: 'gate-handle', plastic: 'ASA', left: 10, takes: 40 } })),
  fitted: Object.fromEntries(everyPart(village).map(({ id, plastic, pieces = 1 }) => [id, { day: 1, plastic, pieces }])),
  // The lens only turns once the light has been round.
  seen: ['the-light'],
  quests: questsAnswered(0),
}
/** The same day, but this one was printed in the wrong plastic and has been asked for again. */
function cracked(part: string): Save {
  const { plastic: right, ...rest } = mended.fitted[part]!
  const plastic = village.plastics.find(({ id }) => id !== right)!.id
  return { ...mended, asked: [part], fitted: { ...mended.fitted, [part]: { ...rest, plastic } } }
}
const neverMended = (part: string): Save => ({ ...mended, fitted: Object.fromEntries(Object.entries(mended.fitted).filter(([id]) => id !== part)) })

const find = (room: RoomId, name: string) => places[room]!.sprites.find(sprite => sprite.name === name)!
/** Ten seconds of it with the lamps lit, four times a second: long enough for any loop to come round. */
const watch = (room: RoomId, name: string, save: Save) => Array.from({ length: 40 }, (_, index) => poseOf(find(room, name), { save, now: index / 4, isCalm: false, lamps: 1, you: { x: 0, y: 0 } }))
const look = (room: RoomId, name: string, save: Save) => watch(room, name, save)[0]?.look ?? null

/** Every picture of a broken thing: where it is, and what it is called. */
const pictures = everyPlace.flatMap(([room, { sprites }]) => sprites.flatMap(({ name, part }) => part ? [{ room, name, part }] : []))

beforeEach(standInCanvas)
afterEach(() => void vi.restoreAllMocks())

describe('a part in the wrong plastic', () => {
  it('looks broken again once it has cracked, wherever there is a job to do on it', () => {
    // 1. Set up: all sixty of them, all nineteen the side quests make and everything down the line, and every room where you can go up to one
    const jobs = everyPlace.flatMap(([room]) => rooms[room].things.flatMap(({ use }) => use.kind === 'part' && use.part !== FOR_THE_SKERRY ? [{ room, part: use.part }] : []))
    const seen = (room: RoomId, part: string, save: Save) => JSON.stringify(pictures.filter(picture => picture.room === room && picture.part === part).map(({ name }) => watch(room, name, save)))

    // 2. Do one thing: crack each of them, and look for any that still look mended
    const missed = jobs.filter(({ room, part }) => seen(room, part, cracked(part)) === seen(room, part, mended))

    // 3. Check: none does, and none of them was left out
    expect(missed).toEqual([])
    expect(new Set(jobs.map(({ part }) => part))).toEqual(new Set(parts))
    expect(parts.filter(part => !hasCracked(village, cracked(part), part))).toEqual([])
  })

  it('has a picture for everything a cracked thing can look like', () => {
    // 1. Set up: every sprite with something to do with a part, and how it looks once that has cracked
    const own = everyPlace.flatMap(([room, { sprites }]) => sprites.flatMap(sprite => (sprite.part ?? sprite.breaksWith) ? [{ room, sprite, part: (sprite.part ?? sprite.breaksWith)! }] : []))
    const looks = own.flatMap(({ room, sprite, part }) => [...new Set(watch(room, sprite.name, cracked(part)).flatMap(pose => pose ? [pose.look] : []))].map(wanted => ({ sprite, wanted })))

    // 2. Do one thing: paint them all
    const empty = looks.filter(({ sprite: { looks: all }, wanted }) => !((typeof all === 'function' ? all(wanted) : all[wanted]?.())?.width))

    // 3. Check: none is missing, and nothing breaks with a part that does not exist
    expect(empty.map(({ sprite, wanted }) => `${sprite.name}/${wanted}`)).toEqual([])
    expect(own.filter(({ part }) => !parts.includes(part)).map(({ sprite }) => sprite.name)).toEqual([])
    expect(everyPlace.flatMap(([, { glows }]) => glows.flatMap(({ breaksWith }) => breaksWith ?? [])).filter(part => !parts.includes(part))).toEqual([])
  })

  it('looks mended until it cracks, and again from the moment a new one is in', () => {
    // 1. Set up: asked for again though the first is as good as new, and a new one fitted in place of a cracked one
    const another = (part: string): Save => ({ ...mended, asked: [part] })
    const putRight = (part: string): Save => ({ ...cracked(part), asked: [], fitted: mended.fitted })
    // The lens gear is in eight pieces, and nobody has a use for a second.
    const single = pictures.filter(({ part }) => part !== 'lens-gear')

    // 2. Do one thing: look for any that do not look the way they do on a good day
    const wrong = [another, putRight].map(save => single.filter(({ room, name, part }) => JSON.stringify(watch(room, name, save(part))) !== JSON.stringify(watch(room, name, mended))))

    // 3. Check: none, either time
    expect(wrong).toEqual([[], []])
  })

  it.each([
    ['garden', 'gate-shut', 'gate-handle', null],
    ['garden', 'gate-open', 'gate-handle', 'cracked'],
    ['allotments', 'gates', 'station-clock-hand', 'open'],
    ['station', 'works-door', 'works-door-crank', 'open'],
    ['works', 'telescope-focus-knob', 'telescope-focus-knob', 'cracked'],
    ['harbour', 'lighthouse-door', 'lighthouse-door-handle', 'cracked'],
    ['street', 'tram', 'tram-lever', 'cracked'],
  ] as const)('leaves open the way it opened: in the %s, the %s', (room, name, part, open) => {
    // 1. Set up: the way as it was before anybody had mended anything
    const shut = look(room, name, neverMended(part))

    // 2. Do one thing: crack the part that opened it
    const now = look(room, name, cracked(part))

    // 3. Check: it is not shut again
    expect(now).toBe(open)
    expect(now).not.toBe(shut)
  })

  it('keeps the visitors it brought', () => {
    // 1. Set up: the girl who wants Gerald, and the queue for number seven
    const visitors = [['duck-girl', 'hook-a-duck-rings'], ['queue', 'dodgem-corner'], ['queue-2', 'dodgem-corner']] as const

    // 2. Do one thing: crack what they came for
    const after = visitors.map(([name, part]) => watch('pier', name, cracked(part)))

    // 3. Check: they carry on as they were, and would not have been there without it
    expect(after).toEqual(visitors.map(([name]) => watch('pier', name, mended)))
    expect(visitors.map(([name, part]) => look('pier', name, neverMended(part)))).toEqual([null, null, null])
  })

  it('leaves the lighthouse lit, with one place empty in a ring that still turns', () => {
    // 1. Set up: the lamp on, and one of its eight pieces split
    const save = cracked('lens-gear')

    // 2. Do one thing: watch the ring go round
    const ring = new Set(watch('lens-room', 'lens-ring', save).map(pose => pose!.look))

    // 3. Check: seven pieces all the way round, and the light as bright as ever
    expect([...ring].every(turn => turn.startsWith('7/'))).toBe(true)
    expect(ring.size).toBeGreaterThan(1)
    expect(watch('lens-room', 'lens-lit', save)).toEqual(watch('lens-room', 'lens-lit', mended))
    expect(watch('lens-room', 'lens-lit', save).every(pose => pose !== null)).toBe(true)
  })

  it('carries the empty place all the way round the lens, and never jumps it back', () => {
    // 1. Set up: a split piece, and half a minute to watch it for
    const ring = find('lens-room', 'lens-ring')
    const seen = (now: number) => poseOf(ring, { save: cracked('lens-gear'), now, isCalm: false, lamps: 1, you: { x: 0, y: 0 } })!.look

    // 2. Do one thing: note how far round it is, ten times a second. There are eight goes to each of the eight places
    const turns = Array.from({ length: 300 }, (_, index) => Number(seen(index / 10).split('/')[1]))
    const steps = turns.slice(1).map((turn, index) => (turn - turns[index]! + 64) % 64)

    // 3. Check: it goes on by a little each time, through every place, and there it is again where it began
    expect(Math.max(...steps)).toBeLessThan(8)
    expect(new Set(turns.map(turn => Math.floor(turn / 8))).size).toBe(8)
    expect(turns.lastIndexOf(0)).toBeGreaterThan(turns.findIndex(turn => turn > 32))
  })

  it('takes with it what came of it: the lights, the tune, the washing', () => {
    // 1. Set up: everything that goes when a part does, on a market evening, a Tuesday and a night, with the other answer to every side quest, with a sign on the stall, and with the mill’s wire on either printer, and with the tram in its new coat
    const goes = everyPlace.flatMap(([room, { sprites }]) => sprites.flatMap(({ name, breaksWith }) => breaksWith ? [{ room, name, breaksWith }] : []))
    const days = [{}, { day: 34, minute: 14.5 * 60, place: 'box-room' as const }, { day: 33, minute: 18.5 * 60 }, { day: 37, minute: 19.2 * 60 }, { minute: 21.5 * 60 }, { quests: questsAnswered(1) }, { rewards: ['painted-sign'] }, ...['first', 'second'].map(wire => ({ place: 'box-room' as const, rewards: ['mill-power'], wire })), { plans: { coat: { money: 300, prints: 6, day: 50 } } }]
    const whenever = (room: RoomId, name: string, save: Save) => JSON.stringify(days.map(day => watch(room, name, { ...save, ...day })))

    // 2. Do one thing: crack the part, and look for any that take no notice
    const unmoved = goes.filter(({ room, name, breaksWith }) => whenever(room, name, cracked(breaksWith)) === whenever(room, name, mended))

    // 3. Check: there are some, and every one of them does
    expect(goes.length).toBeGreaterThan(20)
    expect(unmoved).toEqual([])
  })

  it('is worked out once for a save, and hands back the very same save when nothing has cracked', () => {
    // 1. Set up: one with a cracked gate, and one with nothing wrong
    const save = cracked('gate-handle')

    // 2. Do one thing: ask twice, as two frames would
    const [first, second] = [seenBy('gate-handle', save), seenBy('gate-handle', save)]

    // 3. Check: the gate has no handle, nothing was worked out twice, and nothing else sees any of it
    expect(first.fitted).not.toHaveProperty('gate-handle')
    expect(second).toBe(first)
    expect([seenBy('tram-lever', save), seenBy(undefined, save), seenBy('gate-handle', mended)]).toEqual([save, save, mended])
    expect(seenBy('gate-handle', mended)).toBe(mended)
  })
})

describe('a job that did not come out right', () => {
  const SHOWS = ['too-tight', 'too-loose', 'snapped', 'sticks-out', 'backwards'] as const
  const CATCH = 'hatch-catch'
  const came = (part: string, mistake: typeof SHOWS[number]): Save => ({ ...mended, fitted: { ...mended.fitted, [part]: { ...mended.fitted[part]!, mistake } } })
  const drooping = (part: string, day: number): Save => ({ ...mended, day, cracks: [{ part, day: day + 9, since: 3 }] })
  /** A whole minute of it, ten times a second. */
  const wear = (part: string, save: Save, isCalm = false) => Array.from({ length: 600 }, (_, index) => wearOf(part, { save, now: index / 10, isCalm }))

  it('shows on all of them, and nothing shows on one that came out right, or that somebody has gone off with', () => {
    // 1. Set up: each of the sixty and of what the side quests make, done wrong in each way there is, and done right. Mags’s
    // bottle has gone out with the tide by now, and Tomasz is wearing his watch.
    const here = parts.filter(part => !isTakenAway(village, mended, part))
    const gone = parts.filter(part => isTakenAway(village, mended, part))

    // 2. Do one thing: see what there is to draw on it
    const missed = here.flatMap(part => SHOWS.filter(mistake => wearOf(part, { save: came(part, mistake), now: 0, isCalm: false })?.showing !== mistake))
    const extra = [...parts.filter(part => wearOf(part, { save: mended, now: 0, isCalm: false })), ...gone.filter(part => wearOf(part, { save: came(part, 'too-loose'), now: 0, isCalm: false }))]

    // 3. Check: always the right thing, and never for nothing
    expect(missed).toEqual([])
    expect(extra).toEqual([])
    expect(gone).toEqual(['bottle-stopper', 'watch-buckle'])
  })

  it('has its mark on the thing itself, even when you walk up to it from beside it', () => {
    // 1. Set up: the harbour steps, 44 across and 80 down, which you look at from the tile next to them, and a plate 6 across
    const steps = { left: 16, right: 60, top: 191, bottom: 271 }
    const plate = { left: 100, right: 106, top: 40, bottom: 60 }

    // 2. Do one thing: put a mark at each spot
    const [beside, on, tiny] = [onto({ x: 72, y: 232 }, steps), onto({ x: 40, y: 232 }, steps), onto({ x: 200, y: 50 }, plate)]

    // 3. Check: the first has moved in off the water, the second has not moved, and the last is in the middle
    expect(beside).toEqual({ x: 53, y: 232 })
    expect(on).toEqual({ x: 40, y: 232 })
    expect(tiny).toEqual({ x: 103, y: 50 })
  })

  it('has the string round the front of the owl box and not the foot of its post, and the bit that sticks out on a letter and not under it', () => {
    // 1. Set up: how far down the picture the part you printed goes: the box above its post, and the letters above their stakes
    const printed = [
      { name: 'quest-owl-box', from: 6, to: 28, looks: ['moor', 'bees'] },
      { name: 'quest-white-stones', from: 5, to: 28, looks: ['hello', 'stay'] },
    ]
    const sprites = Object.values(places).flatMap(place => place.sprites)

    // 2. Do one thing: see how far down each has its mark, whichever way you answered
    const downs = printed.flatMap(({ name, from, to, looks }) => looks.map((look) => {
      const { looks: draw, feet, mark } = sprites.find(sprite => sprite.name === name)!
      const { height } = typeof draw === 'function' ? draw(look) : draw[look]!()
      return { name, down: mark!.y - (feet - height), from, to }
    }))

    // 3. Check: on what you printed, all four times
    expect(downs.filter(({ down, from, to }) => down >= from && down <= to)).toHaveLength(4)
  })

  it('has a mark of its own for each, and there is something in every one of them', () => {
    // 1. Set up: a brush that remembers every dot it is asked for
    const dots: string[] = []
    const brush = { fillStyle: '', fillRect: (...at: number[]) => void dots.push(`${brush.fillStyle} ${at.join(',')}`) }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(brush as never)

    // 2. Do one thing: paint all five
    const marks = SHOWS.map((mistake) => {
      dots.length = 0
      paintMark(mistake, 'quiet')
      return dots.join(' ')
    })

    // 3. Check: five pictures, no two the same and none of them empty
    expect(marks.every(mark => mark !== '')).toBe(true)
    expect(new Set(marks).size).toBe(SHOWS.length)
  })

  it('has somewhere to be drawn for every one of the sixty', () => {
    // 1. Set up: every picture in the village with a part to it
    const drawn = new Set(pictures.map(({ part }) => part))

    // 2. Do one thing: look for any with no picture of its own
    const nowhere = parts.filter(part => !drawn.has(part))

    // 3. Check: none
    expect(nowhere).toEqual([])
  })

  it('has it on the front of the lens gear’s ring, where the lens does not hide it', () => {
    // 1. Set up: the ring, which has a lens standing in the middle of it
    const [ring, lens] = [find('lens-room', 'lens-ring'), find('lens-room', 'lens')]

    // 2. Do one thing: see where the mark goes
    const mark = ring.mark!

    // 3. Check: below the foot of the lens, and still on the ring
    expect(mark.y).toBeGreaterThan(lens.feet)
    expect(mark.y).toBeLessThan(ring.feet)
  })

  it('droops from the morning after, and not on the day it went in', () => {
    // 1. Set up: a catch in the wrong plastic, that went in on day 3
    // 2. Do one thing: look at it that day and the next
    const [then, after] = [3, 4].map(day => wearOf(CATCH, { save: drooping(CATCH, day), now: 0, isCalm: false })?.showing ?? null)

    // 3. Check
    expect([then, after]).toEqual([null, 'droops'])
  })

  it('squeaks or rattles now and then, for less than a fifth of the time', () => {
    // 1. Set up: one too tight and one too loose
    const loud = (mistake: 'too-tight' | 'too-loose') => wear(CATCH, came(CATCH, mistake)).filter(seen => seen!.look === 'loud').length / 600

    // 2. Do one thing: watch each for a minute
    const shares = [loud('too-tight'), loud('too-loose')]

    // 3. Check: sometimes, and mostly not
    for (const share of shares) {
      expect(share).toBeGreaterThan(0.05)
      expect(share).toBeLessThan(0.2)
    }
  })

  it('never moves with "Steady lights" on, and still shows what is wrong', () => {
    // 1. Set up: each of them, where nothing moves by itself
    // 2. Do one thing: watch each for a minute
    const looks = SHOWS.map(mistake => new Set(wear(CATCH, came(CATCH, mistake), true).map(seen => JSON.stringify(seen))))

    // 3. Check: one picture each, with the mistake in it
    expect(looks.map(({ size }) => size)).toEqual([1, 1, 1, 1, 1])
    expect(looks.map(([only]) => JSON.parse(only!).showing)).toEqual(SHOWS)
  })
})
