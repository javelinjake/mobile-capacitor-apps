import type { DefinitionLookup } from './catalogue'
import type { AxleDir, Cell, Connection, ConnectorDefinition, PartDefinition, PartInstance, SolidBox, Yaw } from './types'
import type { Dir2 } from './units'
import { AXLE_DIRS } from './types'

/** Size after turning: a quarter turn swaps width and depth. */
export function rotatedSize(size: Cell, yaw: Yaw): Cell {
  return yaw % 2 === 0 ? [size[0], size[1], size[2]] : [size[2], size[1], size[0]]
}

/**
 * Turns a cell of a part a number of quarter turns about the vertical axis, keeping the part's footprint anchored at
 * its minimum corner. One turn sends (x, z) to (depth - 1 - z, x).
 */
export function rotateCell(cell: Cell, size: Cell, yaw: Yaw): Cell {
  let [x, y, z] = cell
  let [w, , d] = size
  for (let turn = 0; turn < yaw; turn++) {
    const nx = d - 1 - z
    const nz = x
    x = nx
    z = nz;
    [w, d] = [d, w]
  }
  return [x, y, z]
}

export function rotateDir(dir: Dir2, yaw: Yaw): Dir2 {
  let [dx, dz] = dir
  for (let turn = 0; turn < yaw; turn++)
    [dx, dz] = [-dz, dx]
  return [dx + 0, dz + 0]
}

export const rotateAxle = (dir: AxleDir, yaw: Yaw): Dir2 => rotateDir(AXLE_DIRS[dir], yaw)

export const add = (a: Cell, b: Cell): Cell => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const key = (cell: readonly number[]) => cell.join(',')

/** A solid box in the part's own frame, turned and moved to its place in the car. Returns the minimum cell and size. */
export function absoluteBox(instance: PartInstance, definition: PartDefinition, solid: SolidBox): SolidBox {
  const a = rotateCell(solid.min, definition.size, instance.yaw)
  const b = rotateCell(
    [solid.min[0] + solid.size[0] - 1, solid.min[1] + solid.size[1] - 1, solid.min[2] + solid.size[2] - 1],
    definition.size,
    instance.yaw,
  )
  const min: Cell = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2])]
  const max: Cell = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])]
  return {
    min: add(instance.pos, min),
    size: [max[0] - min[0] + 1, max[1] - min[1] + 1, max[2] - min[2] + 1],
  }
}

export function absoluteBoxes(instance: PartInstance, definition: PartDefinition) {
  return definition.solids.map(solid => absoluteBox(instance, definition, solid))
}

export function* cellsOfBox(solid: SolidBox): Generator<Cell> {
  for (let x = 0; x < solid.size[0]; x++) {
    for (let y = 0; y < solid.size[1]; y++) {
      for (let z = 0; z < solid.size[2]; z++)
        yield [solid.min[0] + x, solid.min[1] + y, solid.min[2] + z]
    }
  }
}

export function* solidCells(instance: PartInstance, definition: PartDefinition): Generator<Cell> {
  for (const solid of absoluteBoxes(instance, definition))
    yield* cellsOfBox(solid)
}

/** Every connector a definition has, with a stable id. */
export function connectorsOf(definition: PartDefinition): ConnectorDefinition[] {
  const connectors: ConnectorDefinition[] = []
  for (const [x, z] of definition.studs)
    connectors.push({ id: `stud:${x}:${z}`, kind: 'stud', cell: [x, definition.size[1], z] })
  for (const [x, z] of definition.sockets)
    connectors.push({ id: `socket:${x}:${z}`, kind: 'socket', cell: [x, 0, z] })
  definition.axleSockets.forEach((socket, index) =>
    connectors.push({ id: `axle:${index}`, kind: 'axle_socket', cell: socket.cell, dir: socket.dir }))
  if (definition.axlePeg)
    connectors.push({ id: 'peg', kind: 'axle_peg', cell: definition.axlePeg.cell, dir: definition.axlePeg.dir })
  return connectors
}

export interface AbsoluteConnector {
  instanceId: string
  id: string
  kind: ConnectorDefinition['kind']
  /** Stud and socket: the lattice point on the touching face. Axle: the cell the connector sits in. */
  cell: Cell
  dir?: Dir2
}

export function absoluteConnectors(instance: PartInstance, definition: PartDefinition): AbsoluteConnector[] {
  return connectorsOf(definition).map((connector) => {
    const local = connector.kind === 'stud'
      ? rotateCell([connector.cell[0], 0, connector.cell[2]], definition.size, instance.yaw)
      : rotateCell(connector.cell, definition.size, instance.yaw)
    const cell: Cell = connector.kind === 'stud'
      ? add(instance.pos, [local[0], definition.size[1], local[2]])
      : add(instance.pos, local)
    return {
      instanceId: instance.id,
      id: connector.id,
      kind: connector.kind,
      cell,
      dir: connector.dir ? rotateAxle(connector.dir, instance.yaw) : undefined,
    }
  })
}

/** Studs and sockets that meet, and axle sockets that meet a peg across a face. Derived from where parts are. */
export function deriveConnections(instances: readonly PartInstance[], lookup: DefinitionLookup): Connection[] {
  const studs = new Map<string, AbsoluteConnector>()
  const sockets = new Map<string, AbsoluteConnector>()
  const axleSockets: AbsoluteConnector[] = []
  const pegs = new Map<string, AbsoluteConnector>()

  for (const instance of instances) {
    const definition = lookup(instance.defId, instance.defVersion)
    if (!definition)
      continue
    for (const connector of absoluteConnectors(instance, definition)) {
      if (connector.kind === 'stud')
        studs.set(key(connector.cell), connector)
      else if (connector.kind === 'socket')
        sockets.set(key(connector.cell), connector)
      else if (connector.kind === 'axle_socket')
        axleSockets.push(connector)
      else
        pegs.set(`${key(connector.cell)}|${connector.dir!.join(',')}`, connector)
    }
  }

  const connections: Connection[] = []
  for (const [at, stud] of studs) {
    const socket = sockets.get(at)
    if (socket && socket.instanceId !== stud.instanceId) {
      connections.push({
        a: { instanceId: stud.instanceId, connectorId: stud.id },
        b: { instanceId: socket.instanceId, connectorId: socket.id },
        type: 'stud',
      })
    }
  }
  for (const socket of axleSockets) {
    const [dx, dz] = socket.dir!
    const target: Cell = [socket.cell[0] + dx, socket.cell[1], socket.cell[2] + dz]
    const peg = pegs.get(`${key(target)}|${-dx + 0},${-dz + 0}`)
    if (peg) {
      connections.push({
        a: { instanceId: socket.instanceId, connectorId: socket.id },
        b: { instanceId: peg.instanceId, connectorId: peg.id },
        type: 'axle',
      })
    }
  }

  return connections.sort((p, q) =>
    `${p.a.instanceId}${p.a.connectorId}${p.b.instanceId}${p.b.connectorId}`.localeCompare(`${q.a.instanceId}${q.a.connectorId}${q.b.instanceId}${q.b.connectorId}`))
}
