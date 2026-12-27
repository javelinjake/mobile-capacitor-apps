import type { Talker } from '../rules/haggling'
import type { Save, Village } from '../rules/types'
import type { Customer } from './types'
import { CUSTOMER_KINDS } from '../rules/haggling'
import { canGo } from '../rules/jobs'
import { isAtHome, pitchToday } from '../rules/stall'
import { customers } from './customers'
import { villageStories } from './villages'
import { after } from './when'

/** Which of the customers has picked a thing up. */

/** As much of a talker as says who they are: what they have picked up, and what they are after. */
type Stopped = Pick<Talker, 'item' | 'kind'>

/** Weeks between one kind and the next, so that a visitor who can turn up as either is never due as both in one evening. */
const APART = 3

/** A visitor goes by a description, and turns up wherever there is a stall. The rest live here, and stay here. */
const isVisitor = ({ name }: Customer) => name.startsWith('A ')

/** Ines comes in on the train. Everybody else is about once you can get to where they live, or you would be selling to a stranger with a name. */
function hasMet(village: Village, save: Save, { name }: Customer): boolean {
  const theirs = village.parts.filter(({ who }) => who === name)
  return name === 'Ines' ? after('ticket-machine-gear')(village, save) : theirs.length === 0 || theirs.some(({ area }) => canGo(save, area))
}

/** Everybody there is for where your stall is today: at home, or in a lane down the line with people of its own. */
function everyCustomer(save: Save): Customer[] {
  const pitch = pitchToday(save)
  if (!pitch || isAtHome(pitch))
    return customers
  return [...customers.filter(isVisitor), ...villageStories[pitch.area as keyof typeof villageStories].customers ?? []]
}

/**
 * Who each of them is, by what they are after. They take it in turns, a week each, so nobody says the same thing to you again
 * until everybody of their kind has been. Never the same person twice in an evening, and nobody is told that a thing was
 * made for themselves.
 */
export function whoStops(village: Village, save: Save, talkers: readonly Stopped[]): Customer[] {
  const everyone = everyCustomer(save)
  const week = save.seed + Math.floor((save.day - 1) / 7)
  const chosen: Customer[] = []
  for (const { item, kind } of talkers) {
    const madeFor = village.parts.find(({ id }) => id === item)?.who
    const theirKind = everyone.filter(customer => customer.kind === kind)
    // A second of the same kind comes from the other half of them, who are weeks away from their turn.
    const already = chosen.filter(customer => customer.kind === kind).length
    const from = (week + CUSTOMER_KINDS.indexOf(kind) * APART + already * Math.ceil(theirKind.length / 2)) % theirKind.length
    const inTurn = [...theirKind.slice(from), ...theirKind.slice(0, from)].filter(customer => customer.name !== madeFor && hasMet(village, save, customer))
    chosen.push(inTurn.find(({ name }) => !chosen.some(other => other.name === name)) ?? inTurn[0]!)
  }
  return chosen
}
