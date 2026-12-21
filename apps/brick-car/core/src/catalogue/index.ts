import type { PartCategory, PartDefinition } from '../types'
import { PARTS } from './parts'

export { colourHex, DEFAULT_COLOUR, PALETTE, type PaletteColour } from './palette'
export { PARTS }

const byId = new Map(PARTS.map(part => [part.id, part]))

/** A definition lookup. Tests and the editor pass their own; the shipped catalogue is the default. */
export type DefinitionLookup = (id: string, version?: number) => PartDefinition | undefined

export const getDefinition: DefinitionLookup = id => byId.get(id)

export const CATEGORIES: ReadonlyArray<{ id: PartCategory, label: string }> = [
  { id: 'brick', label: 'Bricks' },
  { id: 'plate', label: 'Plates' },
  { id: 'beam', label: 'Beams' },
  { id: 'shaped', label: 'Body' },
  { id: 'fitting', label: 'Chassis' },
  { id: 'wheel', label: 'Wheels' },
  { id: 'detail', label: 'Details' },
]

export const partsIn = (category: PartCategory) => PARTS.filter(part => part.category === category)
