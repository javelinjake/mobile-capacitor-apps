import type { Talker } from '../rules/haggling'
import type { Save, Village } from '../rules/types'
import type { Customer } from './types'
import { canGo } from '../rules/jobs'
import { isAtHome, pitchToday } from '../rules/stall'
import { customers } from './customers'
import { villageStories } from './villages'
import { after } from './when'

/** Which of the customers has picked a thing up. */

/** As much of a talker as says who they are: what they have picked up, what they are after, and the roll. */
type Stopped = Pick<Talker, 'item' | 'kind' | 'roll'>

/** A visitor goes by a description, and turns up wherever there is a stall. The rest live here, and stay here. */
const isVisitor = ({ name }: Customer) => name.startsWith('A ')

/** Ines comes in on the train. Everybody else is about once you can get to where they live, or you would be selling to a stranger with a name. */
function hasMet(village: Village, save: Save, { name }: Customer): boolean {
  const theirs = village.parts.filter(({ who }) => who === name)
  return name === 'Ines' ? after('ticket-machine-gear')(village, save) : theirs.length === 0 || theirs.some(({ area }) => canGo(save, area))
}

/** Everybody who might turn up where your stall is today: at home, or in a lane down the line with people of its own. */
function whoIsAbout(village: Village, save: Save): Customer[] {
  const pitch = pitchToday(save)
  if (!pitch || isAtHome(pitch))
    return customers.filter(customer => hasMet(village, save, customer))
  return [...customers.filter(isVisitor), ...villageStories[pitch.area as keyof typeof villageStories].customers ?? []]
}

/** Who each of them is, by what they are after. Never the same person twice in an evening, and nobody is told that a thing was made for themselves. */
export function whoStops(village: Village, save: Save, talkers: readonly Stopped[]): Customer[] {
  const about = whoIsAbout(village, save)
  const chosen: Customer[] = []
  for (const { item, kind, roll } of talkers) {
    const madeFor = village.parts.find(({ id }) => id === item)?.who
    const theirKind = about.filter(customer => customer.kind === kind && customer.name !== madeFor)
    const fresh = theirKind.filter(({ name }) => !chosen.some(other => other.name === name))
    const fit = fresh.length > 0 ? fresh : theirKind
    chosen.push(fit[roll % fit.length]!)
  }
  return chosen
}
