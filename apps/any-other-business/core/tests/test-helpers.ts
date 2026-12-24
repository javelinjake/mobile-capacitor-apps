import type { Choice, Decision, Meters, Motion, Save, Side, Term } from '../src/types'
import { newSave } from '../src/save/new-save'

/** A normal term in May, with only what a test cares about changed. Meters go in on their own: `termWith({ ducks: 92 })`. */
export function termWith({ residents = 50, budget = 50, echo = 50, ducks = 50, ...term }: Partial<Term> & Partial<Meters> = {}): Term {
  return {
    number: 2,
    seed: 1,
    count: 0,
    facts: [],
    due: [],
    decisions: [],
    current: 'test-motion',
    showing: 'motion',
    ...term,
    meters: term.meters ?? { residents, budget, echo, ducks },
  }
}

type MotionParts = Partial<Omit<Motion, 'yes' | 'no'>> & { yes?: Partial<Choice>, no?: Partial<Choice> }

/** A normal motion from Kev that nudges the budget, with only what a test cares about changed. */
export function motionWith({ yes, no, ...motion }: MotionParts = {}): Motion {
  return {
    id: 'test-motion',
    regular: 'kev',
    text: 'I’ve run out of salt. This is a test.',
    title: 'More salt',
    aside: 'It was a test.',
    weight: 1,
    yes: { label: 'Salt for Kev', moves: { budget: -8 }, ...yes },
    no: { label: 'No salt', moves: { budget: 8 }, ...no },
    ...motion,
  }
}

export function decisionWith(decision: Partial<Decision> = {}): Decision {
  return { motion: 'some-motion', regular: 'rook', side: 'yes', after: { residents: 50, budget: 50, echo: 50, ducks: 50 }, ...decision }
}

/** The same decision a number of times, each with its own id. */
export function decisions(howMany: number, decision: Partial<Decision> = {}): Decision[] {
  return Array.from({ length: howMany }, (_, index) => decisionWith({ motion: `earlier-${index}`, ...decision }))
}

export function saveWith(save: Partial<Save> = {}): Save {
  return { ...newSave(), ...save }
}

export const SIDES: Side[] = ['yes', 'no']
