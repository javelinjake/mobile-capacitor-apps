import type { Neighbour } from '../places/looking'
import type { Thing } from '../places/types'
import type { Part, Save, Village } from '../rules/types'
import type { Outcome } from './outcome'
import { isDone } from '../rules/items'
import { asksToday, canFind, isTooEarly, takeOn } from '../rules/jobs'
import { villageOf } from '../rules/villages'
import { isUnsigned, partWords } from '../story/parts'
import * as told from '../story/told'
import { tell } from './outcome'
import { hearAbout } from './talk'
import { firstTime } from './waking'

/** Looking at something broken that nobody has asked you about. */

/** Tiles away. Near enough to see what you are looking at, and to say something about it. */
const NEAR = 4
export const isBeside = ({ at: tiles }: Thing) => ({ at }: Neighbour) => tiles.some(({ x, y }) => Math.max(Math.abs(x - at.x), Math.abs(y - at.y)) <= NEAR)

/**
 * Most things go straight in your notebook, and whoever it belongs to speaks up if they are standing there (`beside`). A
 * big one that the story turns on does not, nor does one whose day has not come round yet, and you are told why.
 */
export function lookInto(village: Village, save: Save, part: Part, beside: readonly Neighbour[]): Outcome {
  const { id, who } = part
  const { broken, notYet } = partWords[id]!
  if (canFind(village, save, id)) {
    const taken = takeOn(village, save, id)
    const said = beside.some(person => person.who === who) ? hearAbout(taken, id) : firstTime(taken, 'find')
    return { save: said.save, says: [...tell(broken), ...(said.says.length > 0 ? said.says : told.found)] }
  }
  if (notYet && isTooEarly(save, part) && isDone(village, save, 'gate-handle'))
    return { save, says: [...tell(broken), ...tell(notYet)] }
  // Who is behind the small door, and that anybody is, comes out with the note and not before.
  if (isUnsigned(save, id))
    return { save, says: tell(broken) }
  return { save, says: [...tell(broken), ...whyNot(village, save, id, who)] }
}

function whyNot(village: Village, save: Save, id: string, who: string): Outcome['says'] {
  if (!isDone(village, save, 'gate-handle'))
    return told.gateFirst
  if (villageOf(id)?.jobs.includes(id))
    return told.oneThingAtATime
  return asksToday(village, save).some(part => part.id === id) ? told.isAsking(who) : told.toBeAsked
}
