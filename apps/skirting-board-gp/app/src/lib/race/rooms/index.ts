import type { RoomId } from '@ld/skirting-board-gp-core'
import type { RoomDrawing } from './kit'
import { HOUSE, ROOMS } from '@ld/skirting-board-gp-core'
import { PALETTE } from '../palette'
import { drawBedroom } from './bedroom'
import { hall, kitchen, landing, lounge, study } from './downstairs'
import { floorPattern } from './floors'
import { fences, floorMesh, glassWalls, Kit, lines, paper, plainWalls } from './kit'
import { club, conservatory, cup, garage, garden, loft } from './outside'

export type { RoomDrawing } from './kit'

const FURNISH: Record<Exclude<RoomId, 'bedroom'>, (kit: Kit) => void> = { landing, study, kitchen, lounge, hall, garage, garden, loft, conservatory, club, cup }

const EDGES = { walls: plainWalls, glass: glassWalls, fence: fences }

/** Draws a room in blueprint style: dark filled shapes with crisp edges, on its own floor. */
export function drawRoom(id: RoomId): RoomDrawing {
  if (id === 'bedroom')
    return drawBedroom(HOUSE)
  const room = ROOMS[id]
  const kit = new Kit(room)
  EDGES[room.edge](kit)
  FURNISH[id](kit)
  const group = kit.build()
  group.add(paper(), floorMesh(kit.floor, PALETTE.floors[id]), lines(floorPattern(id, kit.floor), id === 'garden' ? PALETTE.leafDark : PALETTE.gridMajor, 0.8))
  return { group, openHallway: () => {} }
}
