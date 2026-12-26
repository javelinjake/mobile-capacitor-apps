import type { AreaId, NearbyId, RoomId, Save, Village } from '@ld/little-fixing-core'
import { areaName, canGo, isPutRight, repairsOf, rooms, setOf } from '@ld/little-fixing-core'
import { STOPS } from '@/game/ride'

/** One of the nine places, for the map and the tram. */
export interface Place {
  id: NearbyId
  name: string
  /** You are in it. */
  isHere: boolean
  /** You can walk there today. */
  isOpen: boolean
  /** What it is shut for: the name of the part that opens it, or the ticket. Nothing when it is open. */
  needs: { part: string } | 'ticket' | null
  /** Put right: one that has drooped or cracked is still to do, as it is on the place’s own page. */
  mended: number
  parts: number
}

export function placesFor(village: Village, save: Save, room: RoomId): Place[] {
  return village.areas.map(({ id }) => {
    const parts = repairsOf(village, setOf(id)!).filter(({ area }) => area === id)
    return {
      id,
      name: areaName(village, id),
      isHere: rooms[room].area === id,
      isOpen: canGo(save, id),
      needs: whatItNeeds(village, save, id),
      mended: parts.filter(part => isPutRight(village, save, part.id)).length,
      parts: parts.length,
    }
  })
}

/** You could be on the tram there from where you are standing. */
export function tramGoesTo(save: Save, room: RoomId, { id, isOpen, isHere }: Place): boolean {
  const stops: readonly string[] = STOPS
  return isOpen && !isHere && save.fitted['tram-lever'] !== undefined && stops.includes(id) && stops.includes(room)
}

function whatItNeeds(village: Village, save: Save, id: AreaId): Place['needs'] {
  if (canGo(save, id))
    return null
  const part = village.parts.find(({ opens }) => opens === id)
  if (part && !save.open.includes(id))
    return { part: part.name }
  // The allotments are unlocked before Len’s tram runs, and nobody mentions a ticket until it does.
  const lever = village.parts.find(({ opens }) => opens === 'harbour')
  return lever && !save.fitted[lever.id] ? { part: lever.name } : 'ticket'
}

/** "Station clock hand" in the middle of a sentence. The F keeps its capital. */
export const lowerFirst = (words: string) => `${words[0]!.toLowerCase()}${words.slice(1)}`

export function mendedWords({ mended, parts }: Place): string {
  return mended === parts ? `All ${parts} mended` : `${mended} of ${parts} mended`
}

/** "It needs the station clock hand." */
export function needsWords({ needs }: Place): string {
  return needs === null ? '' : `It needs the ${needs === 'ticket' ? 'ticket' : lowerFirst(needs.part)}.`
}
