import type { RoomId } from '../places/types'
import type { Save, Village } from '../rules/types'
import type { Next } from './guide'
import { clockWords } from '../clock'
import { rooms } from '../places/rooms'
import { haltFor } from '../places/route'
import { toPutOut } from '../rules/haggling'
import { FOR_THE_STALL } from '../rules/printing'
import { hasStallToCome, openPitch, pitchToday } from '../rules/stall'
import { canRide, RAILCAR_HOME, villageCalled } from '../rules/villages'

/** Your stall, as something to do today. The bed will not let you sleep through one, so the line at the bottom says why. */

const hasSomethingToPutOut = (save: Save) => toPutOut(save).length > 0

/** All there is to sell is still on a printer, and it will be done in time. */
function stillPrinting(save: Save): Next {
  const left = Math.min(...save.printers.flatMap(({ job }) => job?.for === FOR_THE_STALL ? [job.left] : []))
  return { words: `Printing one for the stall, ready at ${clockWords(save.minute + left)}`, to: null }
}

/** Where it stands at home, and which thing on the map it is. */
const AT_HOME = {
  pier: { words: 'on the pier', to: { room: 'pier', thing: 'stall' } },
  street: { words: 'on Pat’s step', to: { room: 'street', thing: 'step-stall' } },
} as const

/** On the pier or on Pat’s step, from anywhere at home. */
function atHome(village: Village, save: Save, area: keyof typeof AT_HOME): Next | null {
  if (!hasStallToCome(village, save))
    return null
  if (!hasSomethingToPutOut(save))
    return stillPrinting(save)
  const { opens, closes } = pitchToday(save)!
  const { words, to } = AT_HOME[area]
  return openPitch(save)
    ? { words: `Your stall’s open ${words} until ${clockWords(closes)}`, to }
    : { words: `Your stall’s ${words} at ${clockWords(opens)}`, to: null }
}

/**
 * Where to be with what is in the box, or null when there is no stall to come today. `here` is the room you are in: from
 * home a table down the line is an hour away, and from beside it, it is only the table.
 */
export function toTheStall(village: Village, save: Save, here: RoomId | null): Next | null {
  const pitch = pitchToday(save)
  if (!pitch)
    return null
  const { area, opens, closes } = pitch
  const isHome = haltFor(here ?? 'bedroom') === RAILCAR_HOME
  if (area === 'pier' || area === 'street')
    return isHome ? atHome(village, save, area) : null
  const hours = save.minute < opens ? `at ${clockWords(opens)}` : `until ${clockWords(closes)}`
  if (rooms[here ?? 'bedroom'].area === area) {
    const isToCome = hasSomethingToPutOut(save) && save.lastStall !== save.day && save.minute < closes
    return isToCome ? { words: `Your table’s open ${hours}`, to: openPitch(save) ? { room: area, thing: 'stall' } : null } : null
  }
  if (!isHome || !hasStallToCome(village, save))
    return null
  if (!hasSomethingToPutOut(save))
    return stillPrinting(save)
  return { words: `Your table’s on at ${villageCalled(area).name} ${hours}`, to: canRide(save, area) ? { room: RAILCAR_HOME, thing: 'railcar' } : null }
}
