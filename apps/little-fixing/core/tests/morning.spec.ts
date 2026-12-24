import type { PlasticId, Save, ThingId, Tile } from '../src'
import { describe, expect, it } from 'vitest'
import { BEDSIDE, clockWords, doorOn, findPath, firstMorning, goal, HOME, isFree, labelFor, lightAt, lines, LONGEST_LINE, newSave, notebook, passTime, press, printerBeeps, printIn, rooms, village, walkTo, whereIsBex } from '../src'
import { saveWith } from './save-with'

const { room, garden } = rooms
const frontDoor: Tile = { x: 13, y: 7 }
const gate: Tile = { x: 13, y: 11 }
const lane: Tile = { x: 13, y: 12 }
const open = saveWith({ open: ['home', 'street'] })

describe('the gate handle, start to finish', () => {
  it('always says what to do next, and what A will do', () => {
    // 1. Set up: Bex has just asked
    let { save } = firstMorning(village, newSave())
    const seen: string[] = []
    const act = (thing: ThingId) => {
      seen.push(`${goal(village, save)} > ${labelFor(save, thing)}`)
      const outcome = press(village, save, thing, 0)
      save = outcome.save
      return outcome
    }

    // 2. Do one thing: play the whole job
    act('gate')
    expect(act('printer').then).toBe('choose')
    save = printIn(village, save, 'ASA').save
    act('printer')
    save = passTime(village, save, 40)
    act('printer')
    const last = act('gate')

    // 3. Check: every step had its own goal and its own button, and the gate is open
    expect(seen).toEqual([
      'Look at the garden gate > Look at the gate',
      'Print a gate handle > Use the printer',
      'Printing. Have a wander, or sit on the bed > Check the print',
      'Pick it up from the printer > Pick it up',
      'Fit the handle to the gate > Fit the handle',
    ])
    expect(last.fitted).toBe('gate-handle')
    expect(save.open).toContain('street')
    expect(goal(village, save)).toBe('The way out is open. Have a look')
  })

  it('never says which plastic is right', () => {
    // 1. Set up: the gate is measured and the printer is free
    const save = saveWith({ asked: ['gate-handle'], measured: ['gate-handle'] })
    const plastics: PlasticId[] = ['PLA', 'PETG', 'TPU', 'ASA']

    // 2. Do one thing: print it in each, and take the plastic’s name out of what you are told
    const told = plastics.map(plastic => printIn(village, save, plastic).says[0]!.words.replace(plastic, '…'))

    // 3. Check: the same words every time
    expect(new Set(told).size).toBe(1)
  })

  it('puts the job in the notebook, and the size once you have measured it', () => {
    // 1. Set up: asked, then measured
    const asked = saveWith({ asked: ['gate-handle'] })
    const measured = saveWith({ asked: ['gate-handle'], measured: ['gate-handle'] })

    // 2. Do one thing: open the notebook each time
    const pages = [asked, measured].map(save => notebook(village, save)[0]!.words)

    // 3. Check: the clue is there from the start, the size only after
    expect(pages[0]).toBe('Gate handle, for Bex. It lives outside, in the sun and the rain. Not measured yet.')
    expect(pages[1]).toBe('Gate handle, for Bex. It lives outside, in the sun and the rain. Square hole 8 mm.')
  })

  it('keeps every line short enough for the speech box', () => {
    // 1. Set up: everything anyone can say
    const everything = [...Object.values(lines).flat(), ...printerBeeps('12:47pm'), ...notebook(village, saveWith({ asked: ['gate-handle'] }))]

    // 2. Do one thing: find the ones that are too long
    const tooLong = everything.filter(line => line.words.length > LONGEST_LINE)

    // 3. Check: there are none
    expect(tooLong).toEqual([])
  })
})

describe('walkTo', () => {
  it('walks up to a shut gate, turns to it and stops', () => {
    // 1. Set up: standing at the front door with the gate shut
    const save = newSave()

    // 2. Do one thing: tap the gate, then tap the lane behind it
    const atGate = walkTo(garden, save, frontDoor, gate, false)
    const pastGate = walkTo(garden, save, frontDoor, lane, false)

    // 3. Check: both end on the tile inside the gate, and the first one presses A
    expect(atGate.path.at(-1)).toEqual({ x: 13, y: 10 })
    expect([atGate.turn, atGate.then]).toEqual(['down', 'press'])
    expect(pastGate.path.at(-1)).toEqual({ x: 13, y: 10 })
  })

  it('walks through the gate once it is open', () => {
    // 1. Set up: the same spot, with the gate open
    const save = open

    // 2. Do one thing: tap the lane
    const walk = walkTo(garden, save, frontDoor, lane, false)

    // 3. Check: it goes straight through
    expect(walk.path).toContainEqual(gate)
    expect(walk.path.at(-1)).toEqual(lane)
  })

  it('turns to a person and talks, from whichever side is nearest', () => {
    // 1. Set up: you in your room, level with Bex and two tiles to her left
    const save = newSave()
    const from = { x: 5, y: 4 }

    // 2. Do one thing: tap her head, which is on the tile above her feet
    const walk = walkTo(room, save, from, { x: 7, y: 3 }, true)

    // 3. Check: you stop beside her, facing her, and A is pressed
    expect(walk.path.at(-1)).toEqual({ x: 6, y: 4 })
    expect([walk.turn, walk.then]).toEqual(['right', 'press'])
  })

  it('goes out through a door you tap', () => {
    // 1. Set up: in your room
    const save = newSave()

    // 2. Do one thing: tap the doormat’s doorway
    const walk = walkTo(room, save, HOME.at, { x: 5, y: 10 }, true)

    // 3. Check: up to the door, then one step more
    expect(walk.path.at(-1)).toEqual({ x: 5, y: 9 })
    expect([walk.turn, walk.then]).toEqual(['down', 'step'])
  })
})

describe('the maps', () => {
  const canReach = (place: typeof room, save: Save, from: Tile, to: Tile, bex: boolean) => findPath(place, tile => isFree(place, save, tile, bex), from, to) !== null

  it('has a way to everything, and no way out until the gate opens', () => {
    // 1. Set up: every thing in both rooms, and the end of the lane
    const inRoom = room.things.map(thing => walkTo(room, newSave(), HOME.at, thing.at[0]!, true).then)
    const end: Tile = { x: 25, y: 13 }

    // 2. Do one thing: try the lane with the gate shut, then open
    const shut = canReach(garden, newSave(), frontDoor, end, true)
    const through = canReach(garden, open, frontDoor, end, true)

    // 3. Check: everything can be used, and the gate is the only way out
    expect(inRoom.every(then => then === 'press')).toBe(true)
    expect([shut, through]).toEqual([false, true])
    expect(garden.things.every(thing => walkTo(garden, open, frontDoor, thing.at[0]!, true).path.length > 0)).toBe(true)
  })

  it('never leaves Bex standing in a doorway', () => {
    // 1. Set up: both rooms, with Bex in her place
    const places = [room, garden]

    // 2. Do one thing: look at the tile inside every door, and the ones where you start and wake up
    const inside = [
      ...places.flatMap(place => place.doors.flatMap(door => door.to === 'street' ? [] : [[rooms[door.to.room], door.to.at] as const])),
      [room, HOME.at] as const,
      [room, BEDSIDE.at] as const,
    ]

    // 3. Check: you can stand on all of them, and every row of both maps is the right length
    expect(inside.every(([place, at]) => isFree(place, newSave(), at, true))).toBe(true)
    expect(places.every(place => place.blocked.length === place.height && place.blocked.every(row => row.length === place.width))).toBe(true)
    expect(doorOn(room, { x: 5, y: 10 })?.to).not.toBe('street')
  })

  it('brings Bex out to watch only while you carry the handle', () => {
    // 1. Set up: empty hands, then a handle in them
    const empty = newSave()
    const carrying = saveWith({ carrying: [{ part: 'gate-handle', plastic: 'ASA' }] })

    // 2. Do one thing: ask where she is
    const where = [empty, carrying].map(whereIsBex)

    // 3. Check: indoors, then in the garden
    expect(where).toEqual(['room', 'garden'])
  })
})

describe('the time of day', () => {
  it('writes the clock the way people say it', () => {
    // 1. Set up: morning, noon, evening and past midnight
    const minutes = [7 * 60, 12 * 60, 20 * 60 + 5, 24 * 60 + 30]

    // 2. Do one thing: turn them into words
    const words = minutes.map(clockWords)

    // 3. Check: no 24 hour clock, and no 0:30
    expect(words).toEqual(['7:00am', '12:00pm', '8:05pm', '12:30am'])
  })

  it('goes gold, plain, orange, rose then blue, with lamps from seven', () => {
    // 1. Set up: the middle of each stretch of the day
    const times = [8, 12, 17, 20, 23].map(hour => hour * 60)

    // 2. Do one thing: look at the light
    const lights = times.map(lightAt)

    // 3. Check: plain means no colour at all, night is #787EC4, and lamps are lit from evening on
    expect(lights[1]!.colour).toEqual([255, 255, 255])
    expect(lights[4]!.colour).toEqual([0x78, 0x7E, 0xC4])
    expect(lights.map(light => light.lamps)).toEqual([0, 0, 0, 1, 1])
    expect(new Set(lights.map(light => light.colour.join())).size).toBe(5)
  })

  it('changes gently, never in one jump', () => {
    // 1. Set up: every minute from 7am to 1am
    const lights = Array.from({ length: 18 * 60 }, (_, minute) => lightAt(7 * 60 + minute))

    // 2. Do one thing: find the biggest change between one minute and the next
    const jumps = lights.slice(1).map((light, index) => Math.max(...light.colour.map((part, channel) => Math.abs(part - lights[index]!.colour[channel]!))))

    // 3. Check: it is a small one
    expect(Math.max(...jumps)).toBeLessThanOrEqual(6)
  })
})
