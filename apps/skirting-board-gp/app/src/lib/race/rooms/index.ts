import type { RoomId } from '@ld/skirting-board-gp-core'
import type { RoomDrawing } from './kit'
import { HOUSE, ROOMS } from '@ld/skirting-board-gp-core'
import { repaint } from '../ink'
import { PALETTE } from '../palette'
import { drawBedroom } from './bedroom'
import { hall, kitchen, landing, lounge, study } from './downstairs'
import { floorPattern } from './floors'
import { fences, floorMesh, glassWalls, Kit, lines, paper, plainWalls } from './kit'
import { club, conservatory, cup, garage, garden, loft } from './outside'
import { bathroom, cellar, playroom, shed, terrace, utility } from './tour'

export type { RoomDrawing } from './kit'

const FURNISH: Record<Exclude<RoomId, 'bedroom'>, (kit: Kit) => void> = { landing, study, kitchen, lounge, hall, garage, garden, loft, conservatory, club, cup, bathroom, playroom, cellar, utility, shed, terrace }

const EDGES = { walls: plainWalls, glass: glassWalls, fence: fences }

/** Draws a room in blueprint style, in the ink of its house: dark filled shapes with crisp edges, on its own floor. */
export function drawRoom(id: RoomId, ink: number): RoomDrawing {
  const drawing = id === 'bedroom' ? drawBedroom(HOUSE) : drawOther(id)
  repaint(drawing.group, ink)
  return drawing
}

function drawOther(id: Exclude<RoomId, 'bedroom'>): RoomDrawing {
  const room = ROOMS[id]
  const kit = new Kit(room)
  EDGES[room.edge](kit)
  FURNISH[id](kit)
  const group = kit.build()
  group.add(paper(), floorMesh(kit.floor, PALETTE.floors[id]), lines(floorPattern(id, kit.floor), id === 'garden' ? PALETTE.leafDark : PALETTE.gridMajor, 0.8))
  return { group, openHallway: () => {} }
}
