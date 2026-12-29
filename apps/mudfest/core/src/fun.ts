import type { Rng } from '@ld/utils/random/rng'
import type { FieldEvent, Person, Weekend } from './state'
import { FUN, GH, GW } from './config'
import { leaveLine } from './lines'
import { squareOf } from './state'

/** Now and then deep mud has hold of a wellie and will not let go. */
export function mayStick(w: Weekend, person: Person, dt: number, rng: Rng, events: FieldEvent[]): boolean {
  const chance = FUN.stuckChance * (w.t - person.late < FUN.newFor ? FUN.newStuck : 1)
  if (person.glad > 0 || person.wary > 0 || rng.next() >= chance * dt)
    return false
  person.stuck = FUN.stuckFor
  person.moving = false
  w.tally.stuck++
  events.push({ kind: 'stuck', person: person.id, x: person.x, y: person.y })
  return true
}

function cheer(w: Weekend, x: number, y: number, reach: number, much: number) {
  for (const other of w.people) {
    if (other.in && !other.gone && Math.hypot(other.x - x, other.y - y) < reach)
      other.mood = Math.min(1, other.mood + much)
  }
}

/** Out they come with a pop, quite often without a wellie. Several quickly is a run, and the crowd counts them. */
export function pullOut(w: Weekend, id: number, events: FieldEvent[]): boolean {
  const person = w.people[id]
  if (!person || person.stuck <= 0 || person.gone)
    return false
  w.run = w.t - w.lastPull <= FUN.runWithin ? w.run + 1 : 1
  w.lastPull = w.t
  const wellie = ((person.id * 37 + w.tick) % 100) / 100 < FUN.loses
  person.stuck = 0
  person.glad = Math.max(person.glad, FUN.glad / 2)
  person.mood = Math.min(1, person.mood + FUN.pullJoy)
  if (wellie) {
    w.wellies.push(person.x, person.y)
    w.tally.wellies++
  }
  cheer(w, person.x, person.y, FUN.pullReach, FUN.pullCheer * Math.min(w.run, FUN.runMost))
  w.tally.pulled++
  w.tally.bestRun = Math.max(w.tally.bestRun, w.run)
  events.push({ kind: 'pop', person: id, x: person.x, y: person.y, run: w.run, wellie })
  return true
}

/** Somebody having a lovely time in the rain takes a run at it. */
export function mayFlop(w: Weekend, person: Person, dt: number, rng: Rng, rain: boolean, events: FieldEvent[]) {
  if (!rain || person.mood < FUN.flopMood || w.t - w.lastFlop < FUN.flopEvery || rng.next() >= FUN.flopChance * dt)
    return
  w.lastFlop = w.t
  leaveLine(w, person)
  person.flop = FUN.flopFor
  // Off across the front of the stage, whichever way has more room.
  const side = person.x < GW / 2 ? 1 : -1
  person.dx = side * 0.94
  person.dy = 0.34
  w.tally.flops++
  events.push({ kind: 'flop', person: person.id, x: person.x, y: person.y })
}

/** Mid-flop: a long skid on the front, and up again at the end of it as brown as the field. */
export function goFlying(w: Weekend, person: Person, dt: number) {
  const slows = person.flop / FUN.flopFor
  const x = person.x + person.dx * FUN.flopSpeed * slows * dt
  const y = person.y + person.dy * FUN.flopSpeed * slows * dt
  if (x > 0.2 && x < GW - 0.2 && y > 0.2 && y < GH - 0.2 && !w.solid[squareOf(x, y)]) {
    person.x = x
    person.y = y
  }
  person.muck = 1
  person.moving = false
  person.flop = Math.max(0, person.flop - dt)
  if (person.flop === 0) {
    person.glad = FUN.glad
    person.mood = Math.min(1, person.mood + FUN.flopJoy)
    cheer(w, person.x, person.y, FUN.pullReach, FUN.flopCheer)
  }
}

/** A thumb in the mud. It splashes whoever is standing there and does nothing else. */
export function splat(w: Weekend, x: number, y: number, amount: number, events: FieldEvent[]) {
  for (const person of w.people) {
    if (person.in && !person.gone && Math.hypot(person.x - x, person.y - y) < 0.7)
      person.muck = Math.min(1, person.muck + 0.12)
  }
  events.push({ kind: 'splat', x, y, amount })
}
