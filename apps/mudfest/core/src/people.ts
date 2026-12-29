import type { Rng } from '@ld/utils/random/rng'
import type { OnStage } from './show'
import type { FieldEvent, Moan, Person, Weekend } from './state'
import { CROWD, FUN, GH, GW, KIT, MOOD, MUD, NEEDS, SLIDE } from './config'
import { AROUND, canStep, flowsFor } from './flow'
import { goFlying, mayFlop, mayStick } from './fun'
import { joinLine, leaveLine, lineSpot } from './lines'
import { footing, tread } from './mud'
import { onStage, raining } from './show'
import { at, HOME, NOWHERE, rollsFor, squareOf, STAGE, stallOf } from './state'

/** The whole crowd, waiting outside the gate. */
export function newCrowd(w: Weekend, count: number): Person[] {
  const rng = rollsFor(w, 'crowd')
  return Array.from({ length: count }, (_, id) => newPerson(id, rng, 7.5 + (rng.next() - 0.5) * 1.6, 20.4 + id * 0.05, id * 0.16))
}

export function newPerson(id: number, rng: Rng, x: number, y: number, late: number): Person {
  return {
    id,
    x,
    y,
    late,
    dry: rng.next() * 0.7,
    full: rng.next() * 0.5,
    food: rng.next() * 0.6,
    mood: 0.7,
    to: NOWHERE,
    spotX: 3.2 + rng.next() * 8.6,
    spotY: 3.6 + rng.next() ** 1.4 * 4.6,
    think: rng.next() * 1.5,
    queued: false,
    wait: 0,
    work: 0,
    there: false,
    in: false,
    gone: false,
    moving: false,
    dx: 0,
    dy: -1,
    muck: 0,
    boots: 0,
    glad: 0,
    stuck: 0,
    wary: 0,
    flop: 0,
    ride: 0,
    sated: rng.next() * SLIDE.again * 0.5,
  }
}

/** The thing worth going to most: how badly they need it, less how far it is and how long the line looks. */
export function choose(w: Weekend, person: Person, stage: OnStage, flows: Map<number, Float32Array>): number {
  const here = squareOf(person.x, person.y)
  let best = NOWHERE
  let most = -99
  const weigh = (id: number, want: number, line: number) => {
    const far = flows.get(id)?.[here] ?? 60
    const worth = want - Math.min(far, 60) * CROWD.farCosts - line * CROWD.lineCosts + (person.to === id ? CROWD.staysPut : 0)
    if (worth > most) {
      most = worth
      best = id
    }
  }
  weigh(STAGE, stage.on ? 0.4 + stage.pull * 0.2 : 0.2, 0)
  for (const stall of w.stalls) {
    if (stall.shut)
      continue
    const line = stall.line.length / KIT[stall.type].serves
    if (stall.type === 'bar')
      weigh(stall.id, person.dry ** 2 * 1.2, line)
    if (stall.type === 'loos')
      weigh(stall.id, person.full ** 2 * 1.35, line)
    if (stall.type === 'chips')
      weigh(stall.id, person.food ** 2 * 1.15, line)
    if (stall.type === 'slide' && person.sated <= 0 && stall.fill >= SLIDE.dry && person.full < 1)
      weigh(stall.id, SLIDE.want * (0.8 + stall.fill * 0.6) * (1 - stage.pull * SLIDE.bandBeats), line)
  }
  return best
}

function think(w: Weekend, person: Person, dt: number, stage: OnStage, flows: Map<number, Float32Array>, rng: Rng) {
  person.think -= dt
  if (person.think > 0 || person.ride > 0)
    return
  person.think = 1.2 + rng.next() * 0.8
  if (stage.slot > 2) {
    leaveLine(w, person)
    person.to = HOME
    return
  }
  if (person.queued && person.wait <= CROWD.patience)
    return
  if (person.queued) {
    leaveLine(w, person)
    person.mood = Math.max(0, person.mood - CROWD.gaveUpCosts)
  }
  person.to = choose(w, person, stage, flows)
}

/** The next place to put a foot. */
function aimOf(w: Weekend, person: Person, flows: Map<number, Float32Array>): [number, number] {
  const stall = stallOf(w, person.to)
  if (person.to === STAGE && person.y < CROWD.watchLine)
    return [person.spotX, person.spotY]
  if (stall) {
    const place = person.queued ? stall.line.indexOf(person.id) : stall.line.length
    const [x, y] = lineSpot(w, stall, Math.max(0, place))
    const far = Math.hypot(x - person.x, y - person.y)
    if (!person.queued && far < 0.92) {
      if (stall.shut)
        Object.assign(person, { to: NOWHERE, think: 0 })
      else
        joinLine(stall, person)
    }
    if (person.queued) {
      person.there = far < 0.27
      return [x, y]
    }
    if (far < 1.7)
      return [x, y]
  }
  const flow = flows.get(person.to)
  if (!flow)
    return [person.x, person.y]
  const gx = Math.min(GW - 1, Math.max(0, Math.floor(person.x)))
  const gy = Math.min(GH - 1, Math.max(0, Math.floor(person.y)))
  let best = at(gx, gy)
  for (const [dx, dy] of AROUND) {
    if (canStep(w, gx, gy, dx, dy) && flow[at(gx + dx, gy + dy)]! < flow[best]!)
      best = at(gx + dx, gy + dy)
  }
  // Everybody keeps to their own bit of the path, so a crowd is a crowd and not a queue.
  return [best % GW + 0.5 + ((person.id * 7) % 9 - 4) * 0.07, Math.floor(best / GW) + 0.5 + ((person.id * 5) % 9 - 4) * 0.07]
}

function walk(w: Weekend, person: Person, dt: number, going: number, aim: [number, number]) {
  const boards = w.boards[squareOf(person.x, person.y)]
  const mud = person.glad > 0 ? going * 0.5 : going
  const speed = CROWD.speed * (1 - CROWD.mudSlows * mud) * (boards ? CROWD.boardsHurry : 1)
  const dx = aim[0] - person.x
  const dy = aim[1] - person.y
  const far = Math.hypot(dx, dy)
  person.moving = far > 0.02
  if (!person.moving)
    return
  const step = Math.min(far, speed * dt)
  person.x += dx / far * step
  person.y += dy / far * step
  person.dx += (dx / far - person.dx) * Math.min(1, dt * 8)
  person.dy += (dy / far - person.dy) * Math.min(1, dt * 8)
  tread(w, person.x, person.y, step * MUD.tread)
  const square = squareOf(person.x, person.y)
  if (boards) {
    w.muck[square] = Math.min(1, w.muck[square]! + person.boots * step * MUD.dirties)
    person.boots = Math.max(0, person.boots - person.boots * MUD.wipes * step)
  }
  else {
    person.boots += (Math.min(1, going * 1.3) - person.boots) * Math.min(1, MUD.boots * step)
  }
}

/**
 * How good a time somebody is having right now. The band is capped before anything is taken off, so nothing on the stage
 * makes up for a full bladder.
 */
export function wants(person: Person, now: { watching: boolean, stage: OnStage, going: number, rain: boolean }): { mood: number, moans: Partial<Record<Moan, number>> } {
  const { watching, stage, going, rain } = now
  const moans: Partial<Record<Moan, number>> = {}
  let mood: number = MOOD.base + (person.glad > 0 ? MOOD.glad : 0)
  if (watching && stage.on)
    mood = Math.min(MOOD.cap, mood + MOOD.watching + MOOD.band * stage.pull ** 2)
  else if (watching)
    mood -= MOOD.emptyStage
  if (person.dry > 1)
    moans.dry = MOOD.thirsty
  if (person.full > 1)
    moans.full = MOOD.bursting
  if (person.food > 1)
    moans.food = MOOD.hungry
  const mud = going > MOOD.mudFrom && person.glad <= 0 ? MOOD.mud * going : 0
  if (mud > 0 || person.stuck > 0)
    moans.mud = mud + (person.stuck > 0 ? MOOD.stuck : 0)
  if (person.queued && person.wait > MOOD.queueAfter)
    moans.queue = MOOD.queueing
  for (const moan of Object.values(moans))
    mood -= moan
  if (rain && stage.band?.twist !== 'rain')
    mood -= MOOD.rain
  return { mood: Math.max(0, mood), moans }
}

/** Everybody thinks, walks, and makes a bit more mud. Returns how many are on the field and how they are doing. */
export function stepPeople(w: Weekend, dt: number, events: FieldEvent[]): { mood: number, count: number } {
  const stage = onStage(w)
  const rain = raining(w)
  const flows = flowsFor(w, Math.round(CROWD.looksRound / dt))
  const rng = rollsFor(w, 'people')
  const twist = stage.on ? stage.band?.twist : null
  let mood = 0
  let count = 0
  let stuck = 0
  for (const person of w.people) {
    if (person.stuck > 0)
      stuck++
  }
  for (const person of w.people) {
    if (person.late > w.t || person.gone)
      continue
    person.in = true
    person.dry += dt / NEEDS.dry * (twist === 'dry' ? NEEDS.thirstyFans : 1)
    person.full += dt / NEEDS.full
    person.food += dt / NEEDS.food * (twist === 'food' ? NEEDS.hungryFans : 1)
    person.glad = Math.max(0, person.glad - dt)
    person.sated = Math.max(0, person.sated - dt)
    if (person.queued)
      person.wait += dt
    const going = footing(w, person.x, person.y)
    person.muck = Math.min(1, Math.max(0, person.muck + (person.moving ? going * MUD.splashes * dt : 0) - (rain ? MUD.washes * dt : 0)))
    if (person.ride > 0) {
      person.moving = false
    }
    else if (person.flop > 0) {
      goFlying(w, person, dt)
    }
    else if (person.stuck > 0) {
      person.moving = false
      person.stuck = Math.max(0, person.stuck - dt)
      person.wary = FUN.stuckRest
    }
    else {
      person.wary = Math.max(0, person.wary - dt)
      think(w, person, dt, stage, flows, rng)
      walk(w, person, dt, going, aimOf(w, person, flows))
      if (person.to === HOME && person.y > GH - 1) {
        person.gone = true
        w.left++
        continue
      }
      if (person.moving && !person.queued && going > FUN.stuckFrom && stuck < FUN.stuckMost && stage.slot <= 2 && mayStick(w, person, dt, rng, events))
        stuck++
    }
    const watching = person.to === STAGE && person.y < CROWD.watchLine
    if (watching && stage.on && person.flop <= 0) {
      tread(w, person.x, person.y, dt * (twist === 'jump' ? MUD.jump : MUD.dance))
      if (going > FUN.flopFrom && person.stuck <= 0)
        mayFlop(w, person, dt, rng, rain, events)
    }
    const now = wants(person, { watching, stage, going, rain })
    for (const [moan, much] of Object.entries(now.moans) as [Moan, number][])
      w.moans[moan] += much * dt
    person.mood = Math.min(1, Math.max(0, person.mood + (now.mood - person.mood) * dt / MOOD.drift))
    mood += person.mood
    count++
  }
  makeRoom(w)
  return { mood, count }
}

const ROOM = CROWD.room

/** Nobody stands inside anybody else. */
function makeRoom(w: Weekend) {
  const cell = 0.346
  const wide = Math.ceil((GW + 2) / cell)
  const cells = new Map<number, Person[]>()
  const keyOf = (person: Person) => (Math.floor(person.y / cell) + 1) * wide + Math.floor(person.x / cell) + 1
  const placed = w.people.filter(person => person.in && !person.gone && person.ride <= 0)
  for (const person of placed) {
    const key = keyOf(person)
    const there = cells.get(key)
    if (there)
      there.push(person)
    else
      cells.set(key, [person])
  }
  for (const person of placed) {
    if (person.queued || person.stuck > 0)
      continue
    const key = keyOf(person)
    for (let row = -wide; row <= wide; row += wide) {
      for (let side = -1; side <= 1; side++) {
        for (const other of cells.get(key + row + side) ?? [])
          shuffleOff(w, person, other)
      }
    }
  }
}

function shuffleOff(w: Weekend, person: Person, other: Person) {
  const dx = person.x - other.x
  const dy = person.y - other.y
  const square = dx * dx + dy * dy
  if (square >= ROOM * ROOM || square < 0.00002)
    return
  const far = Math.sqrt(square)
  const push = (ROOM - far) * 0.12
  const x = person.x + dx / far * push
  const y = person.y + dy / far * push
  if (x > 0 && x < GW && y > 0 && y < GH && !w.solid[squareOf(x, y)]) {
    person.x = x
    person.y = y
  }
}

/** Cheers everybody up, or not. `near` is only the people by the stage. */
export function nudge(w: Weekend, much: number, near = false) {
  for (const person of w.people) {
    if (!near || person.y < CROWD.watchLine)
      person.mood = Math.min(1, Math.max(0, person.mood + much))
  }
}
