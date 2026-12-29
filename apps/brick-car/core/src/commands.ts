import type { DefinitionLookup } from './catalogue'
import type { PlacementIssue } from './placement'
import type { CarDocument, Cell, PartInstance, WheelGroup, Yaw } from './types'
import type { Dir2 } from './units'
import { vehicleAssembly } from './assembly'
import { getDefinition } from './catalogue'
import { makeId } from './documents'
import { absoluteBoxes, absoluteConnectors, add, deriveConnections, rotateCell, rotatedSize } from './lattice'
import { validatePlacement } from './placement'

/**
 * Every edit is one command that either produces a whole new car or fails and changes nothing. The editor keeps one
 * undo entry per command, so a mirrored pair, a grouped move or a paired wheel swap each undo in one step.
 */
export type EditCommand
  = | { type: 'place', defId: string, pos: Cell, yaw: Yaw, colour: string, mirror?: boolean }
    | { type: 'remove', ids: string[] }
    | { type: 'move', ids: string[], delta: Cell }
    | { type: 'rotate', ids: string[], turns: 1 | -1 }
    | { type: 'paint', ids: string[], colour: string }
    | { type: 'duplicate', ids: string[], offset: Cell }
    | { type: 'swap-wheels', ids: string[], defId: string }
    | { type: 'set-forward', forward: Dir2 }
    | { type: 'set-roles', groupId: string, roles: Partial<Pick<WheelGroup, 'drive' | 'steer' | 'brake' | 'steerDirection'>> }
    | { type: 'rename', name: string }

export interface CommandContext {
  lookup?: DefinitionLookup
  /** Where new part and revision ids come from: see `makeId`. Required, so the rules never pick a random source. */
  random: () => number
  now?: number
}

export type CommandResult
  = | { ok: true, car: CarDocument, created: string[] }
    | { ok: false, errors: PlacementIssue[] }

function fail(message: string, code: PlacementIssue['code'] = 'overlap', instanceId?: string): CommandResult {
  return { ok: false, errors: [{ code, message, instanceId }] }
}

/** Where the car's centre plane is, as twice its coordinate on the sideways lattice axis (so half-studs are whole numbers). */
export function centrePlane(car: Pick<CarDocument, 'instances' | 'forward' | 'rootInstanceId'>, lookup: DefinitionLookup = getDefinition) {
  // The sideways axis in lattice terms: x when the car faces along z, z when it faces along x.
  const lateral = (x: number, z: number) => car.forward[1] !== 0 ? x : z
  let low = Infinity
  let high = -Infinity
  const members = new Set(vehicleAssembly(car, lookup)?.instanceIds ?? car.instances.map(instance => instance.id))
  for (const instance of car.instances) {
    const definition = lookup(instance.defId, instance.defVersion)
    if (!definition || definition.wheel || !members.has(instance.id))
      continue
    for (const box of absoluteBoxes(instance, definition)) {
      const a = lateral(box.min[0], box.min[2])
      const b = lateral(box.min[0] + box.size[0], box.min[2] + box.size[2])
      low = Math.min(low, a, b)
      high = Math.max(high, a, b)
    }
  }
  return Number.isFinite(low) ? low + high : 0
}

const MIRROR_YAW: Record<Yaw, Yaw> = { 0: 0, 1: 3, 2: 2, 3: 1 }
const MIRROR_PART: Record<string, string> = { wedge_left: 'wedge_right', wedge_right: 'wedge_left', wing_left: 'wing_right', wing_right: 'wing_left' }

/** The reflection of a placement across the car's centre plane. */
export function mirrorPlacement(
  instance: Pick<PartInstance, 'defId' | 'pos' | 'yaw'>,
  car: Pick<CarDocument, 'instances' | 'forward' | 'rootInstanceId'>,
  lookup: DefinitionLookup = getDefinition,
): { defId: string, pos: Cell, yaw: Yaw } | null {
  const definition = lookup(instance.defId)
  if (!definition)
    return null
  const [, fz] = car.forward
  const plane = centrePlane(car, lookup)
  const size = rotatedSize(definition.size, instance.yaw)
  // The lateral axis is x when the car faces along z, and z when it faces along x.
  const lateralIsX = fz !== 0
  const min = lateralIsX ? instance.pos[0] : instance.pos[2]
  const extent = lateralIsX ? size[0] : size[2]
  // The lateral axis points left (x when facing +z), so mirroring only reverses the lateral coordinate.
  // `plane` is twice the plane's coordinate, so the reflected minimum is plane - min - extent.
  const mirroredMin = plane - min - extent
  const pos: Cell = lateralIsX ? [mirroredMin, instance.pos[1], instance.pos[2]] : [instance.pos[0], instance.pos[1], mirroredMin]
  return { defId: MIRROR_PART[instance.defId] ?? instance.defId, pos, yaw: MIRROR_YAW[instance.yaw] }
}

/**
 * The matching spot on the car's other side for a piece about to go down, or null when there is none: the piece sits
 * across the middle already, or something is in the way over there. The editor then places just the one.
 */
export function mirrorSpot(car: Pick<CarDocument, 'instances' | 'forward' | 'rootInstanceId'>, defId: string, spot: { pos: Cell, yaw: Yaw }, lookup: DefinitionLookup = getDefinition): { defId: string, pos: Cell, yaw: Yaw } | null {
  const first: PartInstance = { id: '__first__', defId, defVersion: 1, pos: spot.pos, yaw: spot.yaw, colour: 'white', config: {} }
  const mirrored = mirrorPlacement(first, car, lookup)
  if (!mirrored)
    return null
  return validatePlacement({ ...first, ...mirrored, id: '__second__' }, [...car.instances, first], lookup).ok ? mirrored : null
}

/** Gives every wheel a group: it joins the group of wheels on the same axle line, or starts one with default roles. */
function assignWheelGroups(car: CarDocument, lookup: DefinitionLookup): CarDocument {
  const [fx, fz] = car.forward
  const alive = new Set(car.instances.map(instance => instance.id))
  let groups = car.wheelGroups
    .map(group => ({ ...group, instanceIds: group.instanceIds.filter(id => alive.has(id)) }))
    .filter(group => group.instanceIds.length > 0)
  const grouped = new Set(groups.flatMap(group => group.instanceIds))
  const wheels = car.instances.filter(instance => lookup(instance.defId, instance.defVersion)?.wheel)
  const axle = (instance: PartInstance) => {
    const definition = lookup(instance.defId, instance.defVersion)!
    const box = absoluteBoxes(instance, definition)[0]!
    return box.min[0] * fx + box.min[2] * fz
  }
  const axleOf = new Map(wheels.map(wheel => [wheel.id, axle(wheel)]))
  const front = Math.max(...[...axleOf.values()], -Infinity)
  for (const wheel of wheels) {
    if (grouped.has(wheel.id))
      continue
    const line = axleOf.get(wheel.id)!
    const match = groups.find(group => group.instanceIds.some(id => axleOf.get(id) === line))
    if (match) {
      groups = groups.map(group => group === match ? { ...group, instanceIds: [...group.instanceIds, wheel.id] } : group)
    }
    else {
      groups = [...groups, { id: `wheels_${wheel.id}`, instanceIds: [wheel.id], drive: true, steer: line === front, brake: true, steerDirection: 1, symmetryWith: null }]
    }
    grouped.add(wheel.id)
  }
  return { ...car, wheelGroups: groups }
}

function finish(car: CarDocument, instances: PartInstance[], created: string[], ctx: CommandContext, changed: ReadonlySet<string>): CommandResult {
  const lookup = ctx.lookup ?? getDefinition
  for (const instance of instances) {
    if (!changed.has(instance.id))
      continue
    const others = instances.filter(other => other.id !== instance.id)
    const result = validatePlacement(instance, others, lookup)
    if (!result.ok)
      return { ok: false, errors: result.errors }
  }
  let next: CarDocument = { ...car, instances, connections: deriveConnections(instances, lookup), updatedAt: ctx.now ?? car.updatedAt }
  next = assignWheelGroups(next, lookup)
  if (!next.rootInstanceId || !instances.some(instance => instance.id === next.rootInstanceId))
    next = { ...next, rootInstanceId: vehicleAssembly(next, lookup)?.instanceIds[0] ?? instances[0]?.id ?? null }
  return { ok: true, car: next, created }
}

function newInstance(defId: string, pos: Cell, yaw: Yaw, colour: string, random: () => number): PartInstance {
  return { id: makeId('p', random), defId, defVersion: 1, pos, yaw, colour, config: {} }
}

/** Runs a command and, when it worked, stamps the new revision: a new id that remembers the one before it. */
export function applyCommand(car: CarDocument, command: EditCommand, ctx: CommandContext): CommandResult {
  const result = runCommand(car, command, ctx)
  if (!result.ok)
    return result
  return { ...result, car: { ...result.car, parentRevisionId: car.revisionId, revisionId: makeId('rev', ctx.random), updatedAt: ctx.now ?? car.updatedAt } }
}

function runCommand(car: CarDocument, command: EditCommand, ctx: CommandContext): CommandResult {
  const lookup = ctx.lookup ?? getDefinition
  const { random } = ctx
  const byId = new Map(car.instances.map(instance => [instance.id, instance]))
  const missing = (ids: readonly string[]) => ids.find(id => !byId.has(id))

  switch (command.type) {
    case 'place': {
      if (!lookup(command.defId))
        return fail('This part is not in the catalogue.', 'unknown_part')
      const first = newInstance(command.defId, command.pos, command.yaw, command.colour, random)
      const added = [first]
      if (command.mirror) {
        const mirrored = mirrorPlacement(first, car, lookup)
        if (!mirrored)
          return fail('The other side does not line up with the studs.')
        const sameSpot = mirrored.pos.every((value, index) => value === first.pos[index]) && mirrored.yaw === first.yaw && mirrored.defId === first.defId
        if (!sameSpot)
          added.push(newInstance(mirrored.defId, mirrored.pos, mirrored.yaw, command.colour, random))
      }
      const instances = [...car.instances, ...added]
      const result = finish(car, instances, added.map(instance => instance.id), ctx, new Set(added.map(instance => instance.id)))
      if (!result.ok)
        return result
      const withRoot = result.car.rootInstanceId ? result.car : { ...result.car, rootInstanceId: first.id }
      return { ...result, car: withRoot }
    }
    case 'remove': {
      const gone = new Set(command.ids)
      return finish(car, car.instances.filter(instance => !gone.has(instance.id)), [], ctx, new Set())
    }
    case 'move': {
      const absent = missing(command.ids)
      if (absent)
        return fail('That piece is no longer there.', 'overlap', absent)
      const moving = new Set(command.ids)
      const instances = car.instances.map(instance => moving.has(instance.id) ? { ...instance, pos: add(instance.pos, command.delta) } : instance)
      return finish(car, instances, [], ctx, moving)
    }
    case 'rotate': {
      const absent = missing(command.ids)
      if (absent)
        return fail('That piece is no longer there.', 'overlap', absent)
      const moving = new Set(command.ids)
      const instances = car.instances.map((instance) => {
        if (!moving.has(instance.id))
          return instance
        const definition = lookup(instance.defId, instance.defVersion)
        if (!definition)
          return instance
        // Turn about the middle of the footprint so the part stays where it is.
        const before = rotatedSize(definition.size, instance.yaw)
        const yaw = ((instance.yaw + (command.turns === 1 ? 1 : 3)) % 4) as Yaw
        const after = rotatedSize(definition.size, yaw)
        const shiftX = Math.floor((before[0] - after[0]) / 2)
        const shiftZ = Math.floor((before[2] - after[2]) / 2)
        return { ...instance, yaw, pos: [instance.pos[0] + shiftX, instance.pos[1], instance.pos[2] + shiftZ] as Cell }
      })
      return finish(car, instances, [], ctx, moving)
    }
    case 'paint': {
      const absent = missing(command.ids)
      if (absent)
        return fail('That piece is no longer there.', 'overlap', absent)
      const painting = new Set(command.ids)
      return finish(car, car.instances.map(instance => painting.has(instance.id) ? { ...instance, colour: command.colour } : instance), [], ctx, new Set())
    }
    case 'duplicate': {
      const absent = missing(command.ids)
      if (absent)
        return fail('That piece is no longer there.', 'overlap', absent)
      const copies = command.ids.map((id) => {
        const original = byId.get(id)!
        return newInstance(original.defId, add(original.pos, command.offset), original.yaw, original.colour, random)
      })
      return finish(car, [...car.instances, ...copies], copies.map(copy => copy.id), ctx, new Set(copies.map(copy => copy.id)))
    }
    case 'swap-wheels': {
      const replacement = lookup(command.defId)
      if (!replacement?.wheel || !replacement.axlePeg)
        return fail('That is not a wheel.', 'unknown_part')
      const absent = missing(command.ids)
      if (absent)
        return fail('That wheel is no longer there.', 'overlap', absent)
      const connections = deriveConnections(car.instances, lookup)
      const swapped = new Map<string, PartInstance>()
      for (const id of command.ids) {
        const wheel = byId.get(id)!
        const link = connections.find(connection => connection.type === 'axle' && (connection.a.instanceId === id || connection.b.instanceId === id))
        if (!link)
          return fail('This wheel is not on an axle.', 'not_connected', id)
        const socketEnd = link.a.instanceId === id ? link.b : link.a
        const holder = byId.get(socketEnd.instanceId)!
        const holderDefinition = lookup(holder.defId, holder.defVersion)!
        const socket = absoluteConnectors(holder, holderDefinition).find(connector => connector.id === socketEnd.connectorId)!
        const hub: Cell = [socket.cell[0] + socket.dir![0], socket.cell[1], socket.cell[2] + socket.dir![1]]
        const local = rotateCell(replacement.axlePeg.cell, replacement.size, wheel.yaw)
        swapped.set(id, { ...wheel, defId: replacement.id, defVersion: replacement.version, pos: [hub[0] - local[0], hub[1] - local[1], hub[2] - local[2]] })
      }
      const instances = car.instances.map(instance => swapped.get(instance.id) ?? instance)
      const check = finish(car, instances, [], ctx, new Set(swapped.keys()))
      if (!check.ok)
        return check
      // The new wheel must still meet its socket: a different peg direction would leave it floating.
      const connectedAfter = new Set(deriveConnections(instances, lookup).filter(c => c.type === 'axle').flatMap(c => [c.a.instanceId, c.b.instanceId]))
      const orphan = [...swapped.keys()].find(id => !connectedAfter.has(id))
      return orphan ? fail('That wheel does not fit here.', 'not_connected', orphan) : check
    }
    case 'set-forward':
      return { ok: true, car: { ...car, forward: command.forward as CarDocument['forward'], updatedAt: ctx.now ?? car.updatedAt }, created: [] }
    case 'set-roles': {
      if (!car.wheelGroups.some(group => group.id === command.groupId))
        return fail('That wheel group is gone.', 'overlap')
      return { ok: true, car: { ...car, wheelGroups: car.wheelGroups.map(group => group.id === command.groupId ? { ...group, ...command.roles } : group), updatedAt: ctx.now ?? car.updatedAt }, created: [] }
    }
    case 'rename':
      return { ok: true, car: { ...car, name: command.name, updatedAt: ctx.now ?? car.updatedAt }, created: [] }
  }
}

/** The undo and redo stacks. One entry per command; the whole car document is the snapshot, so undo is exact. */
export interface History {
  past: CarDocument[]
  present: CarDocument
  future: CarDocument[]
}

export const HISTORY_LIMIT = 200

export const createHistory = (car: CarDocument): History => ({ past: [], present: car, future: [] })

export function commit(history: History, car: CarDocument): History {
  return { past: [...history.past, history.present].slice(-HISTORY_LIMIT), present: car, future: [] }
}

export function undo(history: History): History {
  const previous = history.past[history.past.length - 1]
  return previous ? { past: history.past.slice(0, -1), present: previous, future: [history.present, ...history.future] } : history
}

export function redo(history: History): History {
  const [next, ...rest] = history.future
  return next ? { past: [...history.past, history.present], present: next, future: rest } : history
}

/** Convenience: run a command and commit it, or return the errors and leave the history as it was. */
export function perform(history: History, command: EditCommand, ctx: CommandContext): { history: History, result: CommandResult } {
  const result = applyCommand(history.present, command, ctx)
  return { history: result.ok ? commit(history, result.car) : history, result }
}

export type CarDirection = 'forward' | 'back' | 'left' | 'right' | 'up' | 'down'

/** A one-cell step in a direction relative to the car (forward, left and so on) as a lattice move. Up is one plate. */
export function directionDelta(forward: Dir2, direction: CarDirection, steps = 1): Cell {
  const [fx, fz] = forward
  const left: Dir2 = [fz, -fx]
  // `+ 0` turns a negative zero into a plain zero.
  const cell = (x: number, y: number, z: number): Cell => [x + 0, y + 0, z + 0]
  switch (direction) {
    case 'forward': return cell(fx * steps, 0, fz * steps)
    case 'back': return cell(-fx * steps, 0, -fz * steps)
    case 'left': return cell(left[0] * steps, 0, left[1] * steps)
    case 'right': return cell(-left[0] * steps, 0, -left[1] * steps)
    case 'up': return cell(0, steps, 0)
    case 'down': return cell(0, -steps, 0)
  }
}

/**
 * Where a copy of some parts can go so it overlaps nothing: tried beside the group, then above it. Returns null when
 * nothing nearby is free (the caller then asks the player to make room).
 */
export function suggestDuplicateOffset(car: CarDocument, ids: readonly string[], ctx: CommandContext): Cell | null {
  const lookup = ctx.lookup ?? getDefinition
  const chosen = car.instances.filter(instance => ids.includes(instance.id))
  if (chosen.length === 0)
    return null
  let low: Cell = [Infinity, Infinity, Infinity]
  let high: Cell = [-Infinity, -Infinity, -Infinity]
  for (const instance of chosen) {
    const definition = lookup(instance.defId, instance.defVersion)
    if (!definition)
      continue
    for (const box of absoluteBoxes(instance, definition)) {
      low = [Math.min(low[0], box.min[0]), Math.min(low[1], box.min[1]), Math.min(low[2], box.min[2])]
      high = [Math.max(high[0], box.min[0] + box.size[0]), Math.max(high[1], box.min[1] + box.size[1]), Math.max(high[2], box.min[2] + box.size[2])]
    }
  }
  if (!Number.isFinite(low[0]))
    return null
  const width = high[0] - low[0]
  const height = high[1] - low[1]
  const depth = high[2] - low[2]
  const tries: Cell[] = [[0, height, 0], [width, 0, 0], [-width, 0, 0], [0, 0, depth], [0, 0, -depth], [0, 2 * height, 0], [width, height, 0], [-width, height, 0]]
  return tries.find(offset => applyCommand(car, { type: 'duplicate', ids: [...ids], offset }, ctx).ok) ?? null
}

/** A copy of the whole car as a new car: new ids, same parts, the original untouched. */
export function duplicateCar(car: CarDocument, now: number, random: () => number): CarDocument {
  return {
    ...car,
    carId: makeId('car', random),
    revisionId: makeId('rev', random),
    parentRevisionId: null,
    name: `${car.name} copy`,
    createdAt: now,
    updatedAt: now,
    thumbnailId: null,
  }
}
