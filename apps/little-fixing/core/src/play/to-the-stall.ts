import type { RoomId } from '../places/types'
import type { Save, Village } from '../rules/types'
import type { Next } from './guide'
import { clockWords } from '../clock'
import { rooms } from '../places/rooms'
import { haltFor } from '../places/route'
import { FOR_THE_STALL } from '../rules/printing'
import { hasStallToCome, openPitch, pitchToday } from '../rules/stall'
import { canRide, RAILCAR_HOME, villageCalled } from '../rules/villages'

/** Your stall, as something to do today. The bed will not let you sleep through one, so the line at the bottom says why. */

const isInTheBox = ({ stock }: Save) => Object.keys(stock).length > 0

/** All there is to sell is still on a printer, and it will be done in time. */
function stillPrinting(save: Save): Next {
  const left = Math.min(...save.printers.flatMap(({ job }) => job?.for === FOR_THE_STALL ? [job.left] : []))
  return { words: `Printing one for the stall, ready at ${clockWords(save.minute + left)}`, to: null }
}

/** On the pier, from anywhere at home. */
function onThePier(village: Village, save: Save): Next | null {
  if (!hasStallToCome(village, save))
    return null
  if (!isInTheBox(save))
    return stillPrinting(save)
  const { opens, closes } = pitchToday(save)!
  return openPitch(save)
    ? { words: `Your stall’s open on the pier until ${clockWords(closes)}`, to: { room: 'pier', thing: 'stall' } }
    : { words: `Your stall’s on the pier at ${clockWords(opens)}`, to: null }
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
  if (area === 'pier')
    return isHome ? onThePier(village, save) : null
  const hours = save.minute < opens ? `at ${clockWords(opens)}` : `until ${clockWords(closes)}`
  if (rooms[here ?? 'bedroom'].area === area) {
    const isToCome = isInTheBox(save) && save.lastStall !== save.day && save.minute < closes
    return isToCome ? { words: `Your table’s open ${hours}`, to: openPitch(save) ? { room: area, thing: 'stall' } : null } : null
  }
  if (!isHome || !hasStallToCome(village, save))
    return null
  if (!isInTheBox(save))
    return stillPrinting(save)
  return { words: `Your table’s on at ${villageCalled(area).name} ${hours}`, to: canRide(save, area) ? { room: RAILCAR_HOME, thing: 'railcar' } : null }
}
