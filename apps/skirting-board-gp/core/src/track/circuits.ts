import type { LayoutId } from '../ids'
import type { Floor } from './house'
import type { Circuit, Patch } from './room'
import type { RouteDefinition } from './route'
import { LAYOUT_IDS, roomOf } from '../ids'
import { HOUSE, HOUSE_ROUTES } from './house'
import { ROOMS, STUDY_SHORT, VENUE_ROUTES } from './rooms'
import { TOUR_ROUTES } from './tour-rooms'

/** Every circuit's route. */
export const LAYOUTS: Record<LayoutId, RouteDefinition> = { ...HOUSE_ROUTES, ...VENUE_ROUTES, ...TOUR_ROUTES }

/** The floors a layout may use: the bedroom's hallway only once its door is open. */
export function floorsFor(layout: LayoutId): Floor[] {
  if (layout === 'hallway')
    return [HOUSE.floors.bedroom, HOUSE.floors.hallway]
  const room = roomOf(layout)
  return room === 'bedroom' ? [HOUSE.floors.bedroom] : ROOMS[room].floors
}

/** The parts of each lap that are not plain track. */
const PATCHES: Partial<Record<LayoutId, Patch[]>> = {
  kitchen: [{ surface: 'wet', from: 0.36, to: 0.63 }],
  lounge: [{ surface: 'rug', from: 0.03, to: 0.31 }],
  garage: [{ surface: 'oil', from: 0.32, to: 0.49 }],
  garden: [{ surface: 'gravel', from: 0.6, to: 0.92 }],
  loft: [{ surface: 'dust', from: 0.3, to: 0.62 }],
  conservatory: [{ surface: 'sun', from: 0.33, to: 0.7 }],
  cup: [
    { surface: 'wet', from: 0.05, to: 0.16 },
    { surface: 'rug', from: 0.33, to: 0.55 },
    { surface: 'dust', from: 0.72, to: 0.9 },
  ],
  bathroom: [{ surface: 'wet', from: 0.6, to: 0.86 }],
  playroom: [{ surface: 'rug', from: 0.06, to: 0.24 }],
  cellar: [{ surface: 'dust', from: 0.26, to: 0.44 }],
  utility: [{ surface: 'wet', from: 0.34, to: 0.56 }],
  shed: [{ surface: 'gravel', from: 0.24, to: 0.42 }],
  terrace: [{ surface: 'sun', from: 0.02, to: 0.24 }],
}

/** Every circuit with its room, its ways round and its surfaces. */
export const CIRCUITS = Object.fromEntries(LAYOUT_IDS.map((layout): [LayoutId, Circuit] => [layout, {
  layout,
  room: roomOf(layout),
  route: LAYOUTS[layout],
  ...(layout === 'study' ? { other: STUDY_SHORT } : {}),
  patches: PATCHES[layout] ?? [],
}])) as Record<LayoutId, Circuit>
