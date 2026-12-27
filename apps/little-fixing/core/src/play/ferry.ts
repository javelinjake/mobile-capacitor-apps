import type { Neighbour } from '../places/looking'
import type { Save, Village } from '../rules/types'
import type { Line } from '../story/types'
import type { Outcome } from './outcome'
import { rooms } from '../places/rooms'
import { chatter, noFerry } from '../story/villages/nether-creak/ferry'

/**
 * The ferry at Nether Creak, eleven yards each way. Osk rows it, so there is only one while Osk is on the landing stage.
 * Once the winder is in it goes by itself, at any hour. There is a bridge as well, so nobody is ever stuck on one side.
 */

function isBy({ at }: Neighbour) {
  const { stage } = rooms['nether-creak'].spots
  return at.x === stage!.at.x && at.y === stage!.at.y
}

/** It winds itself across, and Osk can stay where they are. */
export const windsItself = (save: Pick<Save, 'fitted'>): boolean => save.fitted['ferry-winder'] !== undefined
/** Osk puts it right up against the mill’s own stage, from the moment the flag is up. Before that it stops a yard short, and there is a plank. */
export const landsProperly = (save: Pick<Save, 'fitted' | 'seen'>): boolean => save.fitted['flag-clips'] !== undefined || save.seen.includes('the-other-bank')
/** It goes once round in the middle, with nothing to hold the oar. */
export const goesRound = (save: Pick<Save, 'fitted'>): boolean => !windsItself(save) && save.fitted['oar-collar'] === undefined

const isToTheMill = (to: string) => to === 'off-the-ferry-mill'

export const ferryLabel = (save: Save, to: string): string => isToTheMill(to) || windsItself(save) ? 'Take the ferry' : 'Wave to the ferry'

/** Each is said once. After that it is a quiet sort of ferry. */
function words(village: Village, save: Save, to: string): { id: string, says: Line[] } | undefined {
  return chatter.find(({ id, isBack, when }) => !save.seen.includes(id) && (isBack === undefined || isBack !== isToTheMill(to)) && (!when || when(village, save)))
}

/** You are at the edge of the water, and have asked to be on the other side of it. */
export function takeTheFerry(village: Village, save: Save, to: string, people: readonly Neighbour[]): Outcome {
  const isOskHere = people.some(neighbour => neighbour.who === 'Osk' && isBy(neighbour))
  if (!isOskHere && !windsItself(save))
    return { save, says: noFerry }
  const said = isOskHere ? words(village, save, to) : undefined
  return said ? { save: { ...save, seen: [...save.seen, said.id] }, says: said.says, crosses: to } : { save, says: [], crosses: to }
}
