import type { FieldEvent, Person, Stall, StallType, Weekend } from '../src/index'
import { createRng } from '@ld/utils/random/rng'
import { newWeekend, putKit, step, STEP } from '../src/index'
import { joinLine, lineSpot } from '../src/lines'
import { newPerson } from '../src/people'

/** An open field with nobody on it, no troubles coming and dry weather until 74 seconds in. */
export function openField(seed = 1): Weekend {
  const w = newWeekend({ seed })
  w.phase = 'live'
  w.bill = [4, 4, 4]
  w.money = 100_000
  return w
}

/** Somebody who is already on the field, wants for nothing, and is standing where you put them. */
export function addPerson(w: Weekend, x: number, y: number, more: Partial<Person> = {}): Person {
  const person = { ...newPerson(w.people.length, createRng(w.people.length), x, y, 0), in: true, dry: 0, full: 0, food: 0, sated: 999, ...more }
  w.people.push(person)
  return person
}

export function addStall(w: Weekend, type: StallType, gx: number, gy: number): Stall {
  if (!putKit(w, type, gx, gy, true))
    throw new Error('It would not go there.')
  return w.stalls.at(-1)!
}

/** A line already waiting at a stall, everybody in their place. */
export function lineUp(w: Weekend, stall: Stall, count: number, more: Partial<Person> = {}): Person[] {
  return Array.from({ length: count }, (_, i) => {
    const person = addPerson(w, ...lineSpot(w, stall, i), { to: stall.id, ...more })
    joinLine(stall, person)
    return person
  })
}

export function run(w: Weekend, seconds: number, until?: () => boolean): FieldEvent[] {
  const events: FieldEvent[] = []
  for (let i = 0; i < seconds / STEP; i++) {
    if (until?.())
      break
    step(w, events)
  }
  return events
}
