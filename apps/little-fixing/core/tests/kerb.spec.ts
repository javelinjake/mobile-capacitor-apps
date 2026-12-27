import type { Save } from '../src/rules/types'
import { describe, expect, it } from 'vitest'
import { FAILED, inSight, isFree, isInBits, THINGS } from '../src/games/apart'
import numbers from '../src/games/apart.json'
import { isThere } from '../src/places/looking'
import { rooms } from '../src/places/rooms'
import { guide } from '../src/play/guide'
import { labelFor, press } from '../src/play/press'
import { talkTo } from '../src/play/talk'
import { whatsOn } from '../src/play/whats-on'
import { DAYS_IN_A_YEAR } from '../src/rules/calendar'
import { sleep } from '../src/rules/day'
import { doorOnDay, inTheSkip, onTheBench, onTheKerb, pullOff, putDown, putRight, takeHome, underYourArm, workOut } from '../src/rules/kerb'
import { whatShows } from '../src/rules/neat'
import { decodeSave } from '../src/rules/save'
import { village } from '../src/rules/village'
import { idle } from '../src/story/people'
import { fitted, kerbOver, saveWith } from './save-with'

/** The gate is mended, so there is a street to go and look at. */
const out = (day: number, changes: Partial<Save> = {}) => saveWith({ day, open: ['home', 'street'], fitted: fitted('gate-handle'), seen: ['first-morning'], ...changes })
const fresh = saveWith().apart
const taken = (count: number): Save['apart'] => ({ ...fresh, taken: THINGS.slice(0, count).map(({ id }) => id) })

/** Takes whatever is on the bench to bits, and stops at the question. */
function inBits(save: Save): Save {
  const [thing] = onTheBench(save)
  if (!thing || isInBits(thing, save.apart.off))
    return save
  const next = inSight(thing, save.apart.off).find(({ id }) => isFree(thing, save.apart.off, id))!
  return inBits(pullOff(save, next.id))
}
const kerbThings = (save: Save) => Object.values(rooms).flatMap(room => room.things.filter(thing => thing.use.kind === 'kerb' && thing.use.from === 'kerb' && isThere(save, thing)).map(({ id }) => id))

const ON_THE_BENCH = 'puzzle-tin'

describe('kerb day', () => {
  it('is every Wednesday from the first, with one thing outside one door, and a different door the next week', () => {
    // 1. Set up: eight weeks of somebody who never takes anything
    const days = Array.from({ length: 56 }, (_, index) => index + 1)

    // 2. Do one thing: look at all the doors every day
    const found = days.map(day => ({ day, things: kerbThings(out(day)) })).filter(({ things }) => things.length > 0)

    // 3. Check: once a week, one at a time, and never the same door twice running
    expect(found.map(({ day }) => day)).toEqual([3, 10, 17, 24, 31, 38, 45, 52])
    expect(found.every(({ things }) => things.length === 1)).toBe(true)
    expect(found.slice(1).every(({ things }, index) => things[0] !== found[index]!.things[0])).toBe(true)
  })

  it('keeps what you leave for the next Wednesday, and gives you the twelve in order', () => {
    // 1. Set up: somebody who misses two Wednesdays, and somebody who takes the first
    const missed = out(17)
    const took = takeHome(out(3), 'kerb')

    // 2. Do one thing: see what is out next, for each of them
    const next = [onTheKerb(missed)?.id, onTheKerb({ ...took, day: 10 })?.id]

    // 3. Check: the toaster is still waiting, and after it comes the lamp
    expect(next).toEqual(['toaster', 'desk-lamp'])
    expect(onTheKerb(took)).toBeNull()
  })

  it('puts nothing in the road before you can get out of the gate to see it', () => {
    // 1. Set up: the first Wednesday, with the gate still stuck, and with it mended
    const stuck = saveWith({ day: 3, open: ['home'], seen: ['first-morning'] })

    // 2. Do one thing: ask what is outside somebody’s door
    const found = [stuck, out(3)].map(save => onTheKerb(save)?.id ?? null)

    // 3. Check: nothing to hear about yet, and then a toaster
    expect(found).toEqual([null, 'toaster'])
    expect(takeHome(stuck, 'kerb')).toBe(stuck)
  })

  it('has one in the skip by the works as well, from the end of August, and never the same one', () => {
    // 1. Set up: a Wednesday before there is a skip, and one after, with three taken home already
    const [before, later] = [24, 31].map(day => out(day, { apart: taken(3) }))

    // 2. Do one thing: look in the skip and outside the door
    const [early, both] = [before!, later!].map(save => [inTheSkip(save)?.id, onTheKerb(save)?.id])

    // 3. Check: nothing in it at first. Then what has waited the longest, and the next one is by the door
    expect(early).toEqual([undefined, 'wind-up-mouse'])
    expect(both).toEqual(['wind-up-mouse', 'alarm-clock'])
    expect(inTheSkip(takeHome(later!, 'skip'))).toBeNull()
    expect(inTheSkip({ ...takeHome(later!, 'skip'), day: 36 })?.id).toBe('alarm-clock')
  })

  it('has a skip from the very last day of August, and not the day before', () => {
    // 1. Set up: the last two days of August
    const saves = [27, 28].map(day => out(day))

    // 2. Do one thing: look in the skip on each of them
    const found = saves.map(save => inTheSkip(save)?.id ?? null)

    // 3. Check: nothing there, and then a toaster
    expect(found).toEqual([null, 'toaster'])
  })

  it('starts with the toaster in a village that was finished before there was a kerb day', () => {
    // 1. Set up: all sixty mended and in bed by a Wednesday in November, stored by a game that had never heard of any of this
    const { apart: _, ...before } = out(52, { fitted: fitted(...village.parts.map(({ id }) => id)), hasTicket: true, open: village.areas.map(({ id }) => id) })

    // 2. Do one thing: open it again
    const read = decodeSave(village, JSON.parse(JSON.stringify(before)))

    // 3. Check: the first two are out, one in the skip and one by a door, nothing is waiting on the bench, and both can be taken home
    const save = (read as { value: Save }).value
    expect(read.ok).toBe(true)
    expect([inTheSkip(save)?.id, onTheKerb(save)?.id, onTheBench(save)]).toEqual(['toaster', 'desk-lamp', []])
    expect(takeHome(takeHome(save, 'skip'), 'kerb').apart.taken).toEqual(['toaster', 'desk-lamp'])
  })

  it('stops at twelve', () => {
    // 1. Set up: a year of Wednesdays, and somebody who takes everything there is
    let save = out(1)

    // 2. Do one thing: live through it
    for (let day = 1; day <= DAYS_IN_A_YEAR; day++)
      save = takeHome(takeHome({ ...save, day }, 'kerb'), 'skip')

    // 3. Check: all twelve, in order, and nothing after them
    expect(save.apart.taken).toEqual(THINGS.map(({ id }) => id))
    expect([onTheKerb({ ...save, day: 87 }), inTheSkip({ ...save, day: 87 })]).toEqual([null, null])
  })

  it('never leaves anything in front of a door, or where you cannot stand next to it', () => {
    // 1. Set up: every place kerb day puts something, and every tile somebody has to walk over to go through a door
    const places = [...numbers.doors, numbers.skip, numbers.bench].map(({ id, room }) => ({ room: rooms[room as 'street'], thing: rooms[room as 'street'].things.find(thing => thing.id === id)! }))

    // 2. Do one thing: look for one that is on a doorstep, on somebody’s spot, or on top of something else. The puzzle tin is meant to be on top of the bench
    const inTheWay = places.filter(({ room, thing }) => thing.at.some(({ x, y }) =>
      [...Object.values(room.entrances), ...Object.values(room.spots)].some(({ at }) => at.x === x && at.y === y)
      || room.doors.some(door => door.at.some(tile => tile.x === x && tile.y === y))
      || room.things.some(other => other !== thing && other.id !== ON_THE_BENCH && other.at.some(tile => tile.x === x && tile.y === y))))
    const reachable = places.filter(({ room, thing }) => thing.at.some(({ x, y }) => [[0, 1], [1, 0], [-1, 0], [0, -1]].some(([across, down]) => (room.map[y + down!]?.[x + across!] ?? '#') !== '#')))

    // 3. Check: none is, and all of them can be got to
    expect(inTheWay.map(({ thing }) => thing.id)).toEqual([])
    expect(reachable).toHaveLength(places.length)
  })
})

describe('under your arm and on to the bench', () => {
  const kerbOn = (day: number) => rooms[doorOnDay(day).room as 'street'].things.find(({ id }) => id === doorOnDay(day).id)!
  const bench = rooms.bedroom.things.find(({ use }) => use.kind === 'workbench')!

  it('takes no room in your hands, and reads you the note', () => {
    // 1. Set up: Wednesday, with both hands full
    const save = out(3, { canCarry: 1, carrying: [{ part: 'radio-knob', plastic: 'PETG' }] })

    // 2. Do one thing: press A by the café
    const after = press(village, save, { thing: kerbOn(3) }, 0)

    // 3. Check: your hands are as they were, the toaster is under your arm, and you know what is the matter with it
    expect(labelFor(village, save, { thing: kerbOn(3) })).toBe('Pick up the toaster')
    expect(after.save.carrying).toEqual(save.carrying)
    expect(underYourArm(after.save).map(({ id }) => id)).toEqual(['toaster'])
    expect(after.says.map(({ words }) => words)[0]).toContain('It only does one side.')
  })

  it('puts a bench up in your room once there is something to put on it, and never before', () => {
    // 1. Set up: Wednesday, before and after the toaster
    const saves = [out(3), takeHome(out(3), 'kerb')]

    // 2. Do one thing: look for the bench
    const isUp = saves.map(save => isThere(save, bench))

    // 3. Check: your room is as it always was, and then it is not
    expect(isUp).toEqual([false, true])
  })

  it('goes down on the bench when you press A there, and by itself if you go to bed with it', () => {
    // 1. Set up: home with a toaster, late in the day
    const save = { ...takeHome(out(3), 'kerb'), minute: 21 * 60 }

    // 2. Do one thing: press A at the bench, or go to sleep
    const pressed = press(village, save, { thing: bench }, 0)
    const slept = sleep(village, save)

    // 3. Check: it is on the bench either way, and pressing A opens its page
    expect(pressed.then).toEqual({ kind: 'apart', thing: 'toaster' })
    expect([pressed.save, slept].map(after => [underYourArm(after).length, onTheBench(after).map(({ id }) => id)])).toEqual([[0, ['toaster']], [0, ['toaster']]])
  })

  it('is under your arm or on the bench, and never both', () => {
    // 1. Set up: a toaster on the bench, and a lamp just picked up
    const save = takeHome({ ...putDown(takeHome(out(3), 'kerb')), day: 10 }, 'kerb')

    // 2. Do one thing: look at what is where, before you put it down and after
    const where = [save, putDown(save)].map(now => [underYourArm(now), onTheBench(now)].map(things => things.map(({ id }) => id)))

    // 3. Check: the lamp is in one place, and then in the other
    expect(where).toEqual([[['desk-lamp'], ['toaster']], [[], ['toaster', 'desk-lamp']]])
  })

  it('is the very same village when there is nothing under your arm to put down', () => {
    // 1. Set up: a toaster that is on the bench already
    const save = putDown(takeHome(out(3), 'kerb'))

    // 2. Do one thing: put it down again
    const after = putDown(save)

    // 3. Check: nothing has changed
    expect(after).toBe(save)
  })

  it('stays as far apart as you left it, for another day', () => {
    // 1. Set up: a toaster with its sticker off
    const save = pullOff(putDown(takeHome(out(3), 'kerb')), 'sticker')

    // 2. Do one thing: sleep on it
    const after = sleep(village, { ...save, minute: 21 * 60 })

    // 3. Check: the sticker is still off
    expect(after.apart.off).toEqual(['sticker'])
  })
})

describe('knowing why it failed', () => {
  it('gives you the drawing and three for the jar when you are right, and changes nothing at all when you are not', () => {
    // 1. Set up: a toaster in bits, whose lever has melted
    const save = inBits(putDown(takeHome(out(3), 'kerb')))

    // 2. Do one thing: say it snapped, and then say it melted
    const wrong = workOut(save, 'snapped')
    const right = workOut(save, 'melted')

    // 3. Check: nobody minds the first, and the second is worth having
    expect(wrong).toBe(save)
    expect([right.designs, right.apart.jar, right.apart.done, right.apart.off]).toEqual([['toast-rack'], 3, ['toaster'], []])
  })

  it('never gives you a drawing you have already got', () => {
    // 1. Set up: a toaster in bits, and its drawing on your shelf from somewhere else
    const save = { ...inBits(putDown(takeHome(out(3), 'kerb'))), designs: ['toast-rack'] }

    // 2. Do one thing: say what went wrong
    const after = workOut(save, 'melted')

    // 3. Check: still one of it, and the screws are yours all the same
    expect([after.designs, after.apart.jar]).toEqual([['toast-rack'], 3])
  })

  it('cannot be said until everything else is off', () => {
    // 1. Set up: a toaster with nothing off it but the sticker
    const save = pullOff(putDown(takeHome(out(3), 'kerb')), 'sticker')

    // 2. Do one thing: guess
    const after = workOut(save, 'melted')

    // 3. Check: there is no skipping to the end, by guessing or by pulling at it
    expect(after).toBe(save)
    expect(pullOff(save, FAILED)).toBe(save)
  })

  it('gives the twelve drawings in the plan’s order, once each', () => {
    // 1. Set up: somebody with all twelve on the bench
    let save = out(60, { apart: taken(12) })

    // 2. Do one thing: take every one to bits, and say why
    while (onTheBench(save).length > 0)
      save = workOut(inBits(save), onTheBench(save)[0]!.failed.how)

    // 3. Check: twelve things to print, and a jar with thirty-six in it
    expect(save.designs).toEqual(['toast-rack', 'little-lamp', 'dancing-bird', 'walking-mouse', 'egg-timer', 'tea-spoon', 'tiny-tram', 'biscuit-tin-lock', 'toy-boat', 'glasses-stand', 'rubber-chicken', 'bee'])
    expect(save.apart.jar).toBe(36)
  })
})

describe('one from the jar', () => {
  const radio = { thing: rooms.cottage.things.find(({ use }) => use.kind === 'part' && use.part === 'radio-knob')! }
  /** A knob that rattles, and one in the wrong plastic that droops and will crack. */
  const rattling = { fitted: { 'radio-knob': { ...fitted('radio-knob')['radio-knob']!, mistake: 'too-loose' as const } } }
  const drooping = { fitted: { 'radio-knob': { day: 1, plastic: 'PLA' as const, pieces: 1 } }, cracks: [{ part: 'radio-knob', day: 9, since: 1 }] }

  it('puts right something that rattles, or that was going to give way, and leaves its hook the colour it was', () => {
    // 1. Set up: two villages with something wrong with Len’s radio, and three in the jar
    const saves = [rattling, drooping].map(wrong => out(5, { ...wrong, apart: { ...kerbOver, jar: 3 } }))

    // 2. Do one thing: press A on it
    const after = saves.map(save => press(village, save, radio, 0).save)

    // 3. Check: nothing shows, nothing will crack, two are left, and it is not brass
    expect(saves.map(save => whatShows(village, save, 'radio-knob'))).toEqual(['too-loose', 'droops'])
    expect(saves.map(save => labelFor(village, save, radio))).toEqual(['Put the radio right', 'Put the radio right'])
    expect(after.map(save => [whatShows(village, save, 'radio-knob'), save.cracks, save.apart.jar, save.fitted['radio-knob']!.isNeat])).toEqual([[null, [], 2, undefined], [null, [], 2, undefined]])
  })

  it('is never spent on something that is waiting for a new one', () => {
    // 1. Set up: a radio that rattles, with three in the jar, and Len has asked for another knob
    const save = out(5, { ...rattling, asked: ['radio-knob'], apart: { ...kerbOver, jar: 3 } })

    // 2. Do one thing: try the jar on it
    const after = putRight(village, save, 'radio-knob')

    // 3. Check: the very same village, and three in the jar for something else
    expect(after).toBe(save)
  })

  it('is never spent on something with nothing wrong with it, or when there is none', () => {
    // 1. Set up: a radio that is fine, and one that rattles with an empty jar
    const fine = out(5, { fitted: fitted('radio-knob'), apart: { ...kerbOver, jar: 3 } })
    const empty = out(5, rattling)

    // 2. Do one thing: try both
    const after = [fine, empty].map(save => putRight(village, save, 'radio-knob'))

    // 3. Check: the very same villages
    expect(after[0]).toBe(fine)
    expect(after[1]).toBe(empty)
  })
})

describe('hearing about kerb day', () => {
  it('is on the calendar from the first morning, and every Wednesday until the twelve are gone', () => {
    // 1. Set up: the first morning, and somebody with all twelve
    const saves = [saveWith(), out(1, { apart: kerbOver })]

    // 2. Do one thing: look at both months on the page
    const days = saves.map(save => Array.from({ length: 14 }, (_, index) => index + 1).filter(day => whatsOn(village, save, day).some(({ kind }) => kind === 'kerb')))

    // 3. Check: both Wednesdays, and then none
    expect(days).toEqual([[3, 10], []])
  })

  it('is on today’s page only when there is something out there today', () => {
    // 1. Set up: a Wednesday with the gate still stuck, and one with it mended
    const saves = [saveWith({ day: 3, open: ['home'], seen: ['first-morning'] }), out(3)]

    // 2. Do one thing: look at today on the calendar
    const says = saves.map(save => whatsOn(village, save, 3).some(({ kind }) => kind === 'kerb'))

    // 3. Check: nothing while you cannot get out to see, and then kerb day
    expect(says).toEqual([false, true])
  })

  it('is not on the calendar when the last thing there is will be in the skip instead', () => {
    // 1. Set up: a day after the skip came, with two things left in the world, and with one
    const saves = [10, 11].map(count => out(36, { apart: taken(count) }))

    // 2. Do one thing: look at next month’s Wednesday today, and then live to see it
    const promised = saves.map(save => whatsOn(village, save, 45).some(({ kind }) => kind === 'kerb'))
    const there = saves.map(save => kerbThings({ ...save, day: 45 }).length > 0)

    // 3. Check: what it promised is what there was
    expect(promised).toEqual([true, false])
    expect(there).toEqual(promised)
  })

  it('is one line from Bex, only while it is still out there, and in May only on the one day', () => {
    // 1. Set up: every day in May, talking to Bex twice over
    const says = (save: Save) => [0, 1, 2, 3].flatMap(turn => talkTo(village, { ...save, minute: 720 + turn }, 'Bex').says.map(({ words }) => words))
    const days = [1, 2, 3, 4, 5, 6, 7].map(day => out(day, { fitted: fitted('gate-handle', 'printer-feet', 'shelf-pegs', 'shower-bracket'), quests: {}, lastFitted: { Bex: day } }))

    // 2. Do one thing: listen out for kerb day
    const heard = days.filter(save => says(save).some(words => words.includes('kerb day'))).map(({ day }) => day)

    // 3. Check: Wednesday, and not once you have it under your arm
    expect(heard).toEqual([3])
    expect(says(takeHome(days[2]!, 'kerb')).some(words => words.includes('kerb day'))).toBe(false)
  })

  it('is only mentioned in your own room, once it is waiting on the bench', () => {
    // 1. Set up: a Thursday with a toaster on the bench, and the only job there is on the printer
    const job = { asked: ['radio-knob'], measured: ['radio-knob'], lastFitted: Object.fromEntries(Object.keys(idle).map(who => [who, 4])) }
    const save = { ...putDown(takeHome(out(3, job), 'kerb')), day: 4, printers: [{ id: 'printer-1', kind: 'small' as const, job: { part: 'radio-knob', plastic: 'PETG' as const, left: 60, takes: 90 } }] }

    // 2. Do one thing: ask what is next, in your room and in the street
    const lines = (['bedroom', 'street'] as const).map(room => guide(village, save, null, room).words)

    // 3. Check: the toaster in your room, and nothing about it outside
    expect(lines[0]).toBe('Take the toaster apart, if you like')
    expect(lines[1]).not.toContain('toaster')
  })

  it('is on the line at the bottom only while there is nothing better to do', () => {
    // 1. Set up: Wednesday, when nobody has anything new to ask, with a job to get on with, and with that job on the printer
    const job = { asked: ['radio-knob'], measured: ['radio-knob'], lastFitted: Object.fromEntries(Object.keys(idle).map(who => [who, 3])) }
    const busy = out(3, job)
    const waiting = out(3, { ...job, printers: [{ id: 'printer-1', kind: 'small', job: { part: 'radio-knob', plastic: 'PETG', left: 60, takes: 90 } }] })

    // 2. Do one thing: ask what is next
    const lines = [busy, waiting].map(save => guide(village, save, null, 'street').words)

    // 3. Check: the job first, and then the kerb
    expect(lines[0]).not.toContain('Kerb')
    expect(lines[1]).toBe('Kerb day: something’s outside the Chipped Mug')
  })
})
