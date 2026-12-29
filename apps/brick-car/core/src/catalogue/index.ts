import type { PartCategory, PartDefinition } from '../types'
import { PARTS } from './parts'

export { colourFinish, colourHex, DEFAULT_COLOUR, type Finish, PALETTE, type PaletteColour } from './palette'
export { PARTS }

const byId = new Map(PARTS.map(part => [part.id, part]))

/** A definition lookup. Tests and the editor pass their own; the shipped catalogue is the default. */
export type DefinitionLookup = (id: string, version?: number) => PartDefinition | undefined

export const getDefinition: DefinitionLookup = id => byId.get(id)

export const CATEGORIES: ReadonlyArray<{ id: PartCategory, label: string }> = [
  { id: 'fitting', label: 'Chassis' },
  { id: 'wheel', label: 'Wheels' },
  { id: 'brick', label: 'Bricks' },
  { id: 'plate', label: 'Plates' },
  { id: 'shaped', label: 'Slopes' },
  { id: 'window', label: 'Glass' },
  { id: 'tile', label: 'Smooth' },
  { id: 'power', label: 'Power' },
  { id: 'detail', label: 'Details' },
  { id: 'beam', label: 'Beams' },
]

export const partsIn = (category: PartCategory) => PARTS.filter(part => part.category === category)

/** The first tab: enough to build a whole car without opening another. */
export const QUICK_PICKS: readonly string[] = ['chassis_short', 'axle_beam', 'wheel_road', 'wheel_offroad', 'brick_2x4', 'brick_2x2', 'plate_2x4', 'slope_wide', 'curve_bonnet', 'windscreen', 'mudguard', 'engine_v8', 'spoiler', 'driver', 'headlight_flat', 'tile_2x4']

const RECENT_SHOWN = 8

/** The quick tab: what you used last first, then the usual picks, each once. */
export function quickParts(recent: readonly string[], lookup: DefinitionLookup = getDefinition): PartDefinition[] {
  const ids = [...new Set([...recent.slice(0, RECENT_SHOWN), ...QUICK_PICKS])]
  return ids.flatMap(id => lookup(id) ?? [])
}
