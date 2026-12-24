import type { Field, Flock } from '../src'
import { readFileSync } from 'node:fs'
import { makeField, STEP, stepFlock } from '../src'

/** An ordinary field with nothing in it. */
export function openField(sheep = 1): Field {
  return makeField(sheep)
}

/** Moves a flock on with the dog standing still. */
export function wait(flock: Flock, field: Field, seconds: number, dt = STEP) {
  for (let i = 0; i < Math.round(seconds / dt); i++)
    stepFlock(flock, field, { x: flock.dog.x, y: flock.dog.y }, dt)
}

export interface PrototypeMark { step: number, home: number, dog: [number, number], sheep: [number, number, number][], sum: number }
export interface PrototypeField { name: string, count: number, seed: number, marks: PrototypeMark[] }

/** What the tested prototype did with a dog that runs the same scripted way each time. */
export function prototype(): PrototypeField[] {
  return JSON.parse(readFileSync(new URL('./fixtures/prototype.json', import.meta.url), 'utf8')) as PrototypeField[]
}
