import type { FieldEvent, Person, Stall, Weekend } from './state'
import { FUN, KIT, MOOD, NEEDS, SLIDE } from './config'
import { addJob } from './crews'
import { doorOf } from './flow'
import { inside, NOWHERE, rollsFor, squareOf, stallOf } from './state'

/** People stand two by two, this far apart. */
const PAIRS_APART = 0.33
const LONGEST = 40
/** Room to either side of the middle of the line. */
const ELBOWS = 0.2

/** Where the people at the front are served. */
function counterSpot(stall: Stall, i: number): [number, number] {
  const { w, serves } = KIT[stall.type]
  if (stall.type === 'slide')
    return [stall.gx + 0.5 + i, stall.gy - 0.25]
  return [stall.gx + w / 2 + (i - (serves - 1) / 2) * 0.5, stall.gy + 1.23]
}

/**
 * The middle of a line, pair by pair, from behind the counter outwards. It runs straight out until something is in the way,
 * then turns along it, so nobody queues inside a chip van.
 */
export function lineRuns(w: Weekend, stall: Stall): [number, number][] {
  const out = stall.type === 'slide' ? -1 : 1
  let x = stall.gx + KIT[stall.type].w / 2
  let y = doorOf(stall)[1] + (out > 0 ? 0.23 : 0.75)
  let side = x < 7.5 ? 1 : -1
  const spots: [number, number][] = []
  const clear = (nx: number, ny: number) => inside(Math.floor(nx), Math.floor(ny)) && !w.solid[squareOf(nx, ny)] && ny < 19.7
  while (spots.length < LONGEST) {
    if (clear(x, y + out * (PAIRS_APART + ELBOWS))) {
      y += out * PAIRS_APART
    }
    else if (clear(x + side * (0.4 + ELBOWS), y)) {
      x += side * 0.4
    }
    else if (spots.length > 0 && clear(x - side * (0.4 + ELBOWS), y) && spots.every(([sx, sy]) => sx !== x - side * 0.4 || sy !== y)) {
      side = -side
      x += side * 0.4
    }
    else {
      break
    }
    spots.push([x, y])
  }
  return spots.length > 0 ? spots : [[x, y]]
}

const kept = new WeakMap<Weekend, { key: string, runs: Map<number, [number, number][]> }>()

function runOf(w: Weekend, stall: Stall): [number, number][] {
  const key = `${w.stalls.length}:${w.nextId}:${w.holes.length}:${w.day}`
  let all = kept.get(w)
  if (all?.key !== key) {
    all = { key, runs: new Map() }
    kept.set(w, all)
  }
  let run = all.runs.get(stall.id)
  if (!run) {
    run = lineRuns(w, stall)
    all.runs.set(stall.id, run)
  }
  return run
}

/** Where the person at this place in a line stands. */
export function lineSpot(w: Weekend, stall: Stall, place: number): [number, number] {
  const { serves } = KIT[stall.type]
  if (place < serves)
    return counterSpot(stall, place)
  const run = runOf(w, stall)
  const pair = Math.floor((place - serves) / 2)
  const [x, y] = run[Math.min(pair, run.length - 1)]!
  const [px, py] = pair === 0 ? [x, y - 1] : run[Math.min(pair, run.length - 1) - 1] ?? [x, y - 1]
  // Side by side across whichever way the line is going.
  const across = Math.abs(x - px) > Math.abs(y - py)
  const off = place % 2 ? 0.17 : -0.17
  return across ? [x, y + off] : [x + off, y]
}

export function joinLine(stall: Stall, person: Person) {
  stall.line.push(person.id)
  person.queued = true
  person.wait = 0
  person.work = 0
}

export function leaveLine(w: Weekend, person: Person) {
  const stall = person.queued ? stallOf(w, person.to) : undefined
  const place = stall ? stall.line.indexOf(person.id) : -1
  if (stall && place >= 0)
    stall.line.splice(place, 1)
  Object.assign(person, { queued: false, there: false, work: 0, ride: 0 })
}

/** Closes something. Whoever was waiting goes and finds somewhere else, not pleased. */
export function shutStall(w: Weekend, stall: Stall, cross = 0) {
  stall.shut = true
  for (const id of stall.line) {
    const person = w.people[id]!
    Object.assign(person, { queued: false, there: false, work: 0, ride: 0, to: NOWHERE, think: 0 })
    person.mood = Math.max(0, person.mood - cross)
  }
  stall.line = []
}

/** One go at whatever the stall does. */
function serve(w: Weekend, stall: Stall, person: Person, events: FieldEvent[]) {
  const halved = stall.type === 'chips' && w.marks.includes('rival')
  const earned = KIT[stall.type].earns * (halved ? 0.5 : 1)
  w.money += earned
  w.took += earned
  stall.uses++
  person.mood = Math.min(1, person.mood + MOOD.served[stall.type])
  if (stall.type === 'bar') {
    person.dry = 0
    person.full += NEEDS.drinkFills
  }
  if (stall.type === 'loos')
    person.full = 0
  if (stall.type === 'chips')
    person.food = 0
  if (stall.type === 'slide') {
    // Out at the bottom, not back up at the top.
    if (!w.solid[squareOf(person.x, stall.gy + KIT.slide.h + 0.3)])
      person.y = stall.gy + KIT.slide.h + 0.3
    const metres = Math.round((4 + stall.fill * 9 + rollsFor(w, 'ride').next() * 3) * 10) / 10
    stall.fill = Math.max(0, stall.fill - SLIDE.perRide)
    person.mood = Math.min(1, person.mood + SLIDE.joy + SLIDE.joyFull * stall.fill)
    person.muck = 1
    person.sated = SLIDE.again
    w.tally.rides++
    w.tally.longest = Math.max(w.tally.longest, metres)
    events.push({ kind: 'ride', stall: stall.id, x: person.x, y: person.y, metres })
  }
  if (earned > 0)
    events.push({ kind: 'served', stall: stall.id, x: person.x, y: person.y, earned })
}

/** Everybody at the front of a line gets a bit closer to being done. */
export function stepLines(w: Weekend, dt: number, events: FieldEvent[]) {
  for (const stall of w.stalls) {
    const { serves, takes, holds } = KIT[stall.type]
    if (stall.shut || (stall.type === 'slide' && stall.fill < SLIDE.dry))
      continue
    for (const id of stall.line.slice(0, serves)) {
      const person = w.people[id]!
      if (!person.there)
        continue
      person.work += dt
      if (stall.type === 'slide')
        person.ride = Math.min(1, person.work / takes)
      if (person.work < takes)
        continue
      serve(w, stall, person, events)
      stall.line.splice(stall.line.indexOf(id), 1)
      if (stall.type === 'slide')
        person.glad = FUN.glad
      Object.assign(person, { queued: false, there: false, work: 0, ride: 0, wait: 0, to: NOWHERE, think: 0 })
      if (holds && stall.uses >= holds) {
        shutStall(w, stall, MOOD.turnedAway)
        addJob(w, 'loos', stall, events)
        events.push({ kind: 'full', stall: stall.id, x: stall.gx + 1, y: stall.gy + 1 })
        break
      }
    }
  }
}
