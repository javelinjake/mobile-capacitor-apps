import type { Save, Who } from '@ld/little-fixing-core'
import type { HatSort } from '../art/big-days/christmas-dinner/hats'
import type { Moment, Sprite } from '../places/types'
import type { Dressing } from './on-the-day'
import { broughtTo, haveBeenTo, isDressedFor, setUpOf, soFarWith, village, whereIs } from '@ld/little-fixing-core'
import { browOf, HAT, paintHat } from '../art/big-days/christmas-dinner/hats'
import { paintBoardLights, paintLongTable, paintTableEnd } from '../art/big-days/christmas-dinner/on-the-map'
import { paintPartyFlags } from '../art/kit/big-days'
import { seeThrough } from '../places/harbour-helpers'
import { onTheDay } from './on-the-day'

/** Christmas dinner: three tables in one cloth, lights round the board, and a hat on everybody from when you sit down. */

const ID = 'christmas-dinner'
const { comes } = setUpOf(ID)!
const PERSON_TALL = 26
/** So that you can see yourself behind it. */
const overIt = seeThrough(1, 8, [4])

/** Whose hats are where they should be. It is asked every frame, and only changes with the save. */
const wearers = new WeakMap<Save, Set<Who>>()
function wearing(save: Save): Set<Who> {
  const known = wearers.get(save)
  if (known)
    return known
  const now = new Set(comes.flatMap(({ who, room, at: [x, y] }) => {
    const place = whereIs(village, save, who)
    return place?.room === room && place.at.x === x && place.at.y === y ? [who] : []
  }))
  wearers.set(save, now)
  return now
}

/** Somebody hands them round as you sit down: yours, or Kit’s, that were round some chips. */
function hatsOn(save: Save): HatSort | null {
  if (!isDressedFor(save, ID) || !(haveBeenTo(save, ID) || soFarWith(save, ID).isGoing))
    return null
  return broughtTo(save, ID) ? 'printed' : 'chips'
}

const hats = comes.map(({ who, at: [x, y] }, index): Sprite => ({
  name: `big-${ID}-hat-${who}`,
  x: x * 16 + 8 - HAT.width / 2,
  feet: (y + 1) * 16 + 0.42,
  looks: { printed: () => paintHat('printed', index), chips: () => paintHat('chips', index) },
  now: ({ save }: Moment) => {
    const sort = hatsOn(save)
    return sort && wearing(save).has(who) ? sort : null
  },
  at: () => ({ x: 0, y: browOf(who) + 1 - PERSON_TALL }),
}))

export const christmasDinner: Dressing = {
  cafe: [
    onTheDay(ID, 'table', 15, 96, { before: () => paintLongTable(false), after: () => paintLongTable(true) }, { alpha: overIt }),
    // The end of it that is Mrs Lall’s own table every other day, over the top of that.
    onTheDay(ID, 'table-end', 15, 97.5, { before: () => paintTableEnd(false), after: () => paintTableEnd(true) }, { alpha: overIt, at: () => ({ x: 0, y: -1.5 }) }),
    onTheDay(ID, 'lights', 82, -15.5, { before: paintBoardLights }),
    onTheDay(ID, 'lights-lit', 82, -15.5, { before: paintBoardLights }, { isLit: true }),
    onTheDay(ID, 'flags', 0, -38, { before: () => paintPartyFlags(208, 9) }, { layer: 'over' }),
    ...hats,
  ],
}
