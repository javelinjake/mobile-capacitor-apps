import type { DefinitionLookup } from './catalogue'
import type { PartInstance, Yaw } from './types'
import type { Dir2 } from './units'
import { absoluteBoxes, cellsOfBox, rotateDir } from './lattice'
import { PLATE_M, STUD_M } from './units'

export interface AeroWing {
  instanceId: string
  /** Where the downforce acts, in the vehicle frame about the centre of mass: x left, y up, z forward. */
  position: [number, number, number]
  dragArea: number
  /** Downforce per (m/s)^2 after shielding and orientation. */
  downforce: number
  /** 0 to 1: how much of the wing sees clean air. */
  exposure: number
}

export interface AeroEstimate {
  frontArea: number
  sideArea: number
  topArea: number
  wings: AeroWing[]
}

export const lateralOf = (forward: Dir2) => [forward[1], -forward[0]] as const

/**
 * "Estimated airflow": the car is projected onto three planes, counting each column of cells once, so a part hidden
 * behind another adds nothing. Wings see how much of themselves is shielded by parts in front of them, and are weaker
 * when turned side-on to the airflow.
 */
export function estimateAero(
  instances: readonly PartInstance[],
  forward: Dir2,
  lookup: DefinitionLookup,
): AeroEstimate {
  const [fx, fz] = forward
  const [lx, lz] = lateralOf(forward)
  const front = new Set<string>()
  const side = new Set<string>()
  const top = new Set<string>()
  /** Solid cells that are not part of any wing, by lateral column, for shielding. */
  const bodyCells: Array<{ f: number, l: number, y: number }> = []
  const wingCells: Array<{ id: string, f: number, l: number, y: number }> = []
  const wingMeta = new Map<string, { instance: PartInstance, aero: NonNullable<ReturnType<DefinitionLookup>>['aero'], wideAxisYaw: Yaw }>()

  for (const instance of instances) {
    const definition = lookup(instance.defId, instance.defVersion)
    if (!definition)
      continue
    if (definition.aero)
      wingMeta.set(instance.id, { instance, aero: definition.aero, wideAxisYaw: instance.yaw })
    for (const solid of absoluteBoxes(instance, definition)) {
      for (const [cx, cy, cz] of cellsOfBox(solid)) {
        const f = cx * fx + cz * fz
        const l = cx * lx + cz * lz
        front.add(`${l},${cy}`)
        side.add(`${f},${cy}`)
        top.add(`${l},${f}`)
        if (definition.aero)
          wingCells.push({ id: instance.id, f, l, y: cy })
        else
          bodyCells.push({ f, l, y: cy })
      }
    }
    const wheel = definition.wheel
    if (wheel) {
      // A wheel is a disc: add the columns it covers, in plate rows and stud columns.
      const box = absoluteBoxes(instance, definition)[0]!
      const centreY = (box.min[1] + 0.5) * PLATE_M
      const rows = Math.round(wheel.radius / PLATE_M)
      const centreStuds = (box.min[0] + (box.size[0] - 1) / 2) * fx + (box.min[2] + (box.size[2] - 1) / 2) * fz
      const reach = Math.round(wheel.radius / STUD_M)
      for (const [cx, , cz] of cellsOfBox(box)) {
        const l = cx * lx + cz * lz
        for (let row = -rows; row < rows; row++)
          front.add(`${l},${Math.floor(centreY / PLATE_M) + row}`)
      }
      for (let step = -reach; step <= reach; step++) {
        for (let row = -rows; row < rows; row++)
          side.add(`${Math.round(centreStuds) + step},${Math.floor(centreY / PLATE_M) + row}`)
      }
    }
  }

  const wings: AeroWing[] = []
  for (const [id, meta] of wingMeta) {
    const cells = wingCells.filter(cell => cell.id === id)
    if (cells.length === 0 || !meta.aero)
      continue
    const maxF = Math.max(...cells.map(cell => cell.f))
    // Shielded: a body cell upstream of the wing (further forward) in the same lateral column and a row at or above it.
    const columns = new Set(cells.map(cell => `${cell.l}`))
    let blocked = 0
    for (const column of columns) {
      const wingTop = Math.max(...cells.filter(cell => `${cell.l}` === column).map(cell => cell.y))
      const shielded = bodyCells.some(cell => `${cell.l}` === column && cell.f > maxF && cell.y >= wingTop - 1)
      if (shielded)
        blocked++
    }
    const exposure = 1 - 0.85 * (blocked / columns.size)
    // The wing's wide edge (its local x) should lie across the car. Turned the other way it only cuts the air.
    const wide = rotateDir([1, 0], meta.wideAxisYaw)
    const alignment = Math.abs(wide[0] * lx + wide[1] * lz)
    const orientation = alignment > 0.5 ? 1 : 0.2
    const [sumL, sumF, sumY] = cells.reduce((sum, cell) => [sum[0]! + cell.l, sum[1]! + cell.f, sum[2]! + cell.y], [0, 0, 0] as number[])
    const n = cells.length
    wings.push({
      instanceId: id,
      position: [(sumL! / n + 0.5) * STUD_M, (sumY! / n + 0.5) * PLATE_M, (sumF! / n + 0.5) * STUD_M],
      dragArea: meta.aero.dragArea,
      downforce: meta.aero.downforce * exposure * orientation,
      exposure: exposure * orientation,
    })
  }

  return {
    frontArea: front.size * STUD_M * PLATE_M,
    sideArea: side.size * STUD_M * PLATE_M,
    topArea: top.size * STUD_M * STUD_M,
    wings,
  }
}
