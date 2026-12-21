import type { DefinitionLookup } from './catalogue'
import type { Cell, PartDefinition, PartInstance, Yaw } from './types'
import { absoluteConnectors, add, deriveConnections, key, rotateCell, solidCells } from './lattice'

export interface PlacementIssue {
  code: 'overlap' | 'unknown_part' | 'not_connected'
  message: string
  /** The existing part involved, so the editor can highlight it. */
  instanceId?: string
}

export interface PlacementResult {
  ok: boolean
  /** Problems that block the edit. */
  errors: PlacementIssue[]
  /** True when the part touches nothing: allowed in Free Build, where it becomes a loose piece. */
  loose: boolean
}

function occupancy(instances: readonly PartInstance[], lookup: DefinitionLookup, skip?: ReadonlySet<string>) {
  const occupied = new Map<string, string>()
  for (const instance of instances) {
    if (skip?.has(instance.id))
      continue
    const definition = lookup(instance.defId, instance.defVersion)
    if (!definition)
      continue
    for (const cell of solidCells(instance, definition))
      occupied.set(key(cell), instance.id)
  }
  return occupied
}

/**
 * Checks one placement against the rest of the car. Solids may not overlap. A part that touches nothing is reported
 * as loose, which is allowed (it stays in the draft) but is flagged so the editor can show it.
 */
export function validatePlacement(candidate: PartInstance, others: readonly PartInstance[], lookup: DefinitionLookup): PlacementResult {
  const definition = lookup(candidate.defId, candidate.defVersion)
  if (!definition) {
    return { ok: false, errors: [{ code: 'unknown_part', message: 'This part is not in the catalogue.' }], loose: true }
  }
  const occupied = occupancy(others, lookup, new Set([candidate.id]))
  for (const cell of solidCells(candidate, definition)) {
    const owner = occupied.get(key(cell))
    if (owner)
      return { ok: false, errors: [{ code: 'overlap', message: 'Another piece is already here.', instanceId: owner }], loose: false }
  }
  const touching = deriveConnections([...others.filter(other => other.id !== candidate.id), candidate], lookup)
    .some(connection => connection.a.instanceId === candidate.id || connection.b.instanceId === candidate.id)
  return { ok: true, errors: [], loose: others.length > 0 && !touching }
}

export interface PlacementCandidate {
  pos: Cell
  yaw: Yaw
}

/**
 * Every spot where a new part would click onto the car, in every quarter turn: line up each of its connectors with
 * each compatible connector already there. The editor shows these as the highlighted locations.
 */
export function findPlacements(
  definition: PartDefinition,
  existing: readonly PartInstance[],
  lookup: DefinitionLookup,
  yaws: readonly Yaw[] = [0, 1, 2, 3],
): PlacementCandidate[] {
  if (existing.length === 0)
    return [{ pos: [0, 0, 0], yaw: 0 }]

  const targets = existing.flatMap((instance) => {
    const def = lookup(instance.defId, instance.defVersion)
    return def ? absoluteConnectors(instance, def) : []
  })
  const probe: PartInstance = { id: '__probe__', defId: definition.id, defVersion: definition.version, pos: [0, 0, 0], yaw: 0, colour: 'white', config: {} }
  const found = new Map<string, PlacementCandidate>()

  for (const yaw of yaws) {
    const turned: PartInstance = { ...probe, yaw }
    for (const mine of absoluteConnectors(turned, definition)) {
      for (const target of targets) {
        let origin: Cell | null = null
        if ((mine.kind === 'socket' && target.kind === 'stud') || (mine.kind === 'stud' && target.kind === 'socket')) {
          origin = [target.cell[0] - mine.cell[0], target.cell[1] - mine.cell[1], target.cell[2] - mine.cell[2]]
        }
        else if (mine.kind === 'axle_peg' && target.kind === 'axle_socket' && mine.dir![0] === -target.dir![0] && mine.dir![1] === -target.dir![1]) {
          const hub: Cell = [target.cell[0] + target.dir![0], target.cell[1], target.cell[2] + target.dir![1]]
          origin = [hub[0] - mine.cell[0], hub[1] - mine.cell[1], hub[2] - mine.cell[2]]
        }
        else if (mine.kind === 'axle_socket' && target.kind === 'axle_peg' && mine.dir![0] === -target.dir![0] && mine.dir![1] === -target.dir![1]) {
          origin = [target.cell[0] - mine.cell[0] - mine.dir![0], target.cell[1] - mine.cell[1], target.cell[2] - mine.cell[2] - mine.dir![1]]
        }
        if (!origin)
          continue
        const candidate = { pos: origin, yaw }
        found.set(`${key(origin)}|${yaw}`, candidate)
      }
    }
  }

  return [...found.values()].filter((candidate) => {
    const instance: PartInstance = { ...probe, pos: candidate.pos, yaw: candidate.yaw }
    return validatePlacement(instance, existing, lookup).ok
  }).sort((a, b) => b.pos[1] - a.pos[1] || a.pos[0] - b.pos[0] || a.pos[2] - b.pos[2] || a.yaw - b.yaw)
}

/** Where a part's own cell lands once placed: handy for tests and for highlighting. */
export function cellOf(instance: PartInstance, definition: PartDefinition, local: Cell): Cell {
  return add(instance.pos, rotateCell(local, definition.size, instance.yaw))
}
