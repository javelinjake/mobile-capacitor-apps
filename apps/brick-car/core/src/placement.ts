import type { DefinitionLookup } from './catalogue'
import type { AbsoluteConnector } from './lattice'
import type { Cell, PartDefinition, PartInstance, Yaw } from './types'
import { absoluteConnectors, add, deriveConnections, key, rotateCell, rotatedSize, solidCells } from './lattice'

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

/** How a part would hold on: standing on studs, hanging from below, or on an axle. */
export type PlacementSide = 'top' | 'under' | 'axle'

export interface PlacementCandidate {
  pos: Cell
  yaw: Yaw
  side: PlacementSide
}

/** One number per lattice cell, for the sets below: a string per cell made a long chassis take seconds to place. */
const packed = (x: number, y: number, z: number) => ((x + 1024) * 2048 + (z + 1024)) * 2048 + (y + 1024)

/**
 * Every spot where a new part would click onto the car, in every quarter turn: line up each of its connectors with
 * each compatible connector already there, and keep the ones where nothing is in the way. The car's filled cells are
 * worked out once, not once per spot, so this stays quick enough to run as a piece is picked up on a phone.
 */
export function findPlacements(
  definition: PartDefinition,
  existing: readonly PartInstance[],
  lookup: DefinitionLookup,
  yaws: readonly Yaw[] = [0, 1, 2, 3],
): PlacementCandidate[] {
  if (existing.length === 0)
    return [{ pos: [0, 0, 0], yaw: yaws[0] ?? 0, side: 'top' }]

  const filled = new Set<number>()
  const targets: AbsoluteConnector[] = []
  for (const instance of existing) {
    const def = lookup(instance.defId, instance.defVersion)
    if (!def)
      continue
    for (const cell of solidCells(instance, def))
      filled.add(packed(cell[0], cell[1], cell[2]))
    targets.push(...absoluteConnectors(instance, def))
  }

  const probe: PartInstance = { id: '__probe__', defId: definition.id, defVersion: definition.version, pos: [0, 0, 0], yaw: 0, colour: 'white', config: {} }
  const spots: PlacementCandidate[] = []
  for (const yaw of yaws) {
    const turned: PartInstance = { ...probe, yaw }
    const cells = [...solidCells(turned, definition)]
    const found = new Map<number, PlacementCandidate>()
    const offer = (x: number, y: number, z: number, side: PlacementSide) => {
      const id = packed(x, y, z)
      const seen = found.get(id)
      // Standing on something beats hanging from something, when a spot does both.
      if (!seen || (side === 'top' && seen.side === 'under'))
        found.set(id, { pos: [x, y, z], yaw, side })
    }
    for (const mine of absoluteConnectors(turned, definition)) {
      for (const target of targets) {
        const facing = mine.dir && target.dir && mine.dir[0] === -target.dir[0] && mine.dir[1] === -target.dir[1]
        if (mine.kind === 'socket' && target.kind === 'stud')
          offer(target.cell[0] - mine.cell[0], target.cell[1] - mine.cell[1], target.cell[2] - mine.cell[2], 'top')
        else if (mine.kind === 'stud' && target.kind === 'socket')
          offer(target.cell[0] - mine.cell[0], target.cell[1] - mine.cell[1], target.cell[2] - mine.cell[2], 'under')
        else if (mine.kind === 'axle_peg' && target.kind === 'axle_socket' && facing)
          offer(target.cell[0] + target.dir![0] - mine.cell[0], target.cell[1] - mine.cell[1], target.cell[2] + target.dir![1] - mine.cell[2], 'axle')
        else if (mine.kind === 'axle_socket' && target.kind === 'axle_peg' && facing)
          offer(target.cell[0] - mine.cell[0] - mine.dir![0], target.cell[1] - mine.cell[1], target.cell[2] - mine.cell[2] - mine.dir![1], 'axle')
      }
    }
    for (const spot of found.values()) {
      const [px, py, pz] = spot.pos
      if (cells.every(cell => !filled.has(packed(cell[0] + px, cell[1] + py, cell[2] + pz))))
        spots.push(spot)
    }
  }
  return spots.sort((a, b) => b.pos[1] - a.pos[1] || a.pos[0] - b.pos[0] || a.pos[2] - b.pos[2] || a.yaw - b.yaw)
}

/** Pieces that belong under a car are offered there first; everything else goes on top. */
const HANGS_UNDER = new Set(['axle_beam', 'mount'])

/** Which side to offer first for a part, and whether there is another side to switch to. */
export function placementSides(definition: PartDefinition, candidates: readonly PlacementCandidate[]): { first: PlacementSide, both: boolean } {
  const top = candidates.some(candidate => candidate.side === 'top')
  const under = candidates.some(candidate => candidate.side === 'under')
  if (candidates.some(candidate => candidate.side === 'axle') && definition.wheel)
    return { first: 'axle', both: false }
  if (HANGS_UNDER.has(definition.shape) && under)
    return { first: 'under', both: top }
  return { first: top ? 'top' : 'under', both: top && under }
}

/** The middle of the face a part holds on by, once placed, in studs and plates (not whole cells). */
export function contactPoint(definition: PartDefinition, candidate: PlacementCandidate): [number, number, number] {
  const size = rotatedSize(definition.size, candidate.yaw)
  const y = candidate.side === 'under' ? candidate.pos[1] + size[1] : candidate.side === 'axle' ? candidate.pos[1] + size[1] / 2 : candidate.pos[1]
  return [candidate.pos[0] + size[0] / 2, y, candidate.pos[2] + size[2] / 2]
}

/** Plates are 0.4 of a stud tall. Height counts extra, so a finger on a low step does not pick the roof above it. */
const HEIGHT_WEIGHT = 0.4 * 1.8
/** A spot already chosen is left only for one at least this much nearer (studs), so the piece does not flicker. */
const STICKY_STUDS = 0.3

/**
 * The spot a finger means: the one whose middle is nearest to where the finger is on the car, or -1 when there are no
 * spots. `point` is in studs and plates. `current` is the spot showing now, which wins a near tie.
 */
export function nearestPlacement(definition: PartDefinition, candidates: readonly PlacementCandidate[], point: readonly [number, number, number], current = -1): number {
  let best = -1
  let bestScore = Infinity
  candidates.forEach((candidate, index) => {
    const at = contactPoint(definition, candidate)
    const score = Math.hypot(at[0] - point[0], (at[1] - point[1]) * HEIGHT_WEIGHT, at[2] - point[2]) - (index === current ? STICKY_STUDS : 0)
    if (score < bestScore) {
      best = index
      bestScore = score
    }
  })
  return best
}

/**
 * The next spot in one direction from the one showing: what the nudge arrows step to. Straight on beats off to the
 * side, and staying level beats climbing. Returns `current` when there is nothing further that way.
 */
export function nudgePlacement(definition: PartDefinition, candidates: readonly PlacementCandidate[], current: number, step: readonly [number, number]): number {
  const here = candidates[current]
  if (!here)
    return current
  const from = contactPoint(definition, here)
  let best = current
  let bestScore = Infinity
  candidates.forEach((candidate, index) => {
    const at = contactPoint(definition, candidate)
    const dx = at[0] - from[0]
    const dz = at[2] - from[2]
    const along = dx * step[0] + dz * step[1]
    if (along < 0.25)
      return
    const across = Math.abs(dx * step[1] - dz * step[0])
    const score = along + across * 2.5 + Math.abs(at[1] - from[1]) * 0.12
    if (score < bestScore) {
      best = index
      bestScore = score
    }
  })
  return best
}

/** Where a part's own cell lands once placed: handy for tests and for highlighting. */
export function cellOf(instance: PartInstance, definition: PartDefinition, local: Cell): Cell {
  return add(instance.pos, rotateCell(local, definition.size, instance.yaw))
}
