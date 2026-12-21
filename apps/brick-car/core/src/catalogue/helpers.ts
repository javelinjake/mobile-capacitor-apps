import type { Cell, PartCategory, PartDefinition, PartShape, SolidBox } from '../types'

/** Kilograms per cell of solid (a cell is one stud by one stud by one plate). Provisional. */
export const MASS_PER_CELL = 0.0035

export function allCells(w: number, d: number): Array<[number, number]> {
  const cells: Array<[number, number]> = []
  for (let x = 0; x < w; x++) {
    for (let z = 0; z < d; z++)
      cells.push([x, z])
  }
  return cells
}

export const box = (min: Cell, size: Cell): SolidBox => ({ min, size })

export const cellCount = (solids: SolidBox[]) => solids.reduce((sum, solid) => sum + solid.size[0] * solid.size[1] * solid.size[2], 0)

interface BlockOptions {
  shape?: PartShape
  solids?: SolidBox[]
  studs?: Array<[number, number]> | null
  sockets?: Array<[number, number]> | null
  mass?: number
  /** Mass is cells x MASS_PER_CELL x this. */
  density?: number
  structural?: boolean
  materialSlots?: string[]
}

/** A part made of one stack of cells: studs on top, sockets underneath. Most of the catalogue is this. */
export function block(id: string, category: PartCategory, label: string, w: number, h: number, d: number, options: BlockOptions = {}): PartDefinition {
  const solids = options.solids ?? [box([0, 0, 0], [w, h, d])]
  return {
    id,
    version: 1,
    category,
    label,
    shape: options.shape ?? 'box',
    size: [w, h, d],
    solids,
    mass: options.mass ?? cellCount(solids) * MASS_PER_CELL * (options.density ?? 1),
    studs: options.studs === null ? [] : options.studs ?? allCells(w, d),
    sockets: options.sockets === null ? [] : options.sockets ?? allCells(w, d),
    axleSockets: [],
    materialSlots: options.materialSlots ?? ['body'],
    structural: options.structural ?? true,
  }
}
