import type { Who } from '../rules/types'
import type { RoomId, Standing } from './types'
import { EVERYTHING } from '../rules/book'

/**
 * Where everybody stands on the morning after the last of it: Pat, Bex and Len inside your gate, and all the rest along the
 * lane. The way down the path, through the gate and along the middle of the lane is left clear, both ways.
 */
const ROOM: RoomId = 'garden'
const at = (x: number, y: number, facing: Standing['facing']): Standing => ({ at: { x, y }, facing })

const standing: Record<Who, Standing> = {
  // Inside the gate.
  'Pat': at(14, 10, 'left'),
  'Bex': at(12, 10, 'right'),
  'Len': at(11, 9, 'right'),
  // Along the hedge.
  'Olwen': at(5, 12, 'right'),
  'Mr Cole': at(6, 12, 'right'),
  'Fitz': at(7, 12, 'right'),
  'Joyce': at(8, 12, 'right'),
  'Mrs Lall': at(9, 12, 'right'),
  'Sunita': at(10, 12, 'right'),
  'Wren': at(11, 12, 'right'),
  'Marta': at(12, 12, 'right'),
  'Ida': at(14, 12, 'left'),
  'Merrin': at(15, 12, 'left'),
  'Noor': at(16, 12, 'left'),
  'Arthur': at(18, 12, 'left'),
  'Tomasz': at(19, 12, 'left'),
  // Across the lane, where there is more room for a drum.
  'Stan': at(6, 14, 'right'),
  'Hilda': at(7, 14, 'right'),
  'Cyril': at(8, 14, 'right'),
  'Bea': at(9, 14, 'up'),
  'Dev': at(10, 14, 'right'),
  'Ines': at(11, 14, 'up'),
  'Kit': at(12, 14, 'right'),
  'Mags': at(14, 14, 'left'),
  'Dov': at(15, 14, 'up'),
  'Perpetua': at(16, 14, 'left'),
  'Osk': at(17, 14, 'left'),
  'Jory': at(18, 14, 'up'),
  'Morwenna': at(19, 14, 'left'),
  // As far from Stan as there is lane, to keep it level.
  'Dot': at(20, 14, 'left'),
}

export const atYourGate = (who: Who): Standing & { room: RoomId } => ({ room: ROOM, ...standing[who] })

/** Their spots in a room, by name, and the two for the scene: Mags, who cannot wait, and Pat, who has counted. */
export function gateSpots(room: RoomId): Record<string, Standing> {
  return room === ROOM ? { ...Object.fromEntries(Object.entries(standing).map(([who, place]) => [`gate-${who}`, place])), [`scene-${EVERYTHING}`]: standing.Mags, [`scene-${EVERYTHING}-2`]: standing.Pat } : {}
}
