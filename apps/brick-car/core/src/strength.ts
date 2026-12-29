import type { DefinitionLookup } from './catalogue'
import type { CarDocument, Connection, PartInstance } from './types'
import type { Dir2, Vec3 } from './units'
import { vehicleAssembly } from './assembly'
import { absoluteBoxes, deriveConnections } from './lattice'
import { PLATE_M, STUD_M } from './units'

/**
 * How well a car holds together. A piece stays on while the studs holding it are stronger than what a crash asks of
 * them: the more studs, the stronger; the more weight hanging off a joint, and the taller it stands, the weaker.
 * Pure: the same car hit the same way always breaks the same way.
 */
export interface StrengthConfiguration {
  /** What one stud holds, as momentum: kilograms x metres per second. */
  studHold: number
  /** The same for a wheel pushed on to an axle. */
  axleHold: number
  /** Axles and wheel mounts lock on: their studs hold this many times better, so the bodywork goes before the wheels. */
  gearHold: number
  /** How much harder a tall stack is to hold than a flat one: per unit of its height over the width of its lowest piece. */
  leverage: number
  /** Pieces this close (m) to where the car was hit take the knock directly. */
  knockRadius: number
  /** How much of the car's own weight lands on the pieces that were hit. */
  knockShare: number
  /** A change in speed smaller than this (m/s) never breaks anything: kerbs and landings on wheels are free. */
  safeSpeedChange: number
  /** Studs beyond this many in one joint add nothing. */
  studCap: number
}

export const STRENGTH_V1: StrengthConfiguration = {
  studHold: 0.3,
  axleHold: 2.4,
  gearHold: 3.2,
  leverage: 0.3,
  knockRadius: 0.12,
  knockShare: 0.25,
  safeSpeedChange: 1.6,
  studCap: 16,
}

/** How the simulation turns what happens to a car into knocks. */
export const IMPACT_V1 = {
  /** A crash is over a few ticks at most: the change in speed is added up over this many. */
  windowTicks: 3,
  /** Or it is over as soon as a tick changes the speed by less than this share of what the crash has so far. */
  quietShare: 0.25,
  /** The springs take some of a landing: this share of the falling speed reaches the bricks. */
  landingShare: 0.9,
  /** Off the ground for this many ticks before a landing counts. */
  airTicks: 6,
  /** After a knock, another only counts within this long (s) if it is clearly harder. */
  settleSeconds: 0.25,
  harder: 1.15,
  /** Pieces that come off keep this share of the speed the car had, and are flung out by this share of the knock. */
  carryOn: 0.65,
  fling: 0.16,
  lift: 0.14,
} as const

/** A crash, in the car's own lattice frame (metres from the lattice origin, before turning to face forward). */
export interface Knock {
  /** Where the car was hit. */
  point: Vec3
  /** The change in speed it caused, m/s, and which way it pushed: a vector. */
  change: Vec3
}

interface Node {
  instance: PartInstance
  mass: number
  centre: Vec3
  half: Vec3
  wheel: boolean
  gear: boolean
}

interface Joint {
  a: string
  b: string
  studs: number
  axle: boolean
}

const GEAR = new Set(['axle_beam', 'mount'])

function nodesOf(instances: readonly PartInstance[], lookup: DefinitionLookup): Map<string, Node> {
  const nodes = new Map<string, Node>()
  for (const instance of instances) {
    const definition = lookup(instance.defId, instance.defVersion)
    if (!definition)
      continue
    const low: [number, number, number] = [Infinity, Infinity, Infinity]
    const high: [number, number, number] = [-Infinity, -Infinity, -Infinity]
    for (const box of absoluteBoxes(instance, definition)) {
      for (let axis = 0; axis < 3; axis++) {
        const unit = axis === 1 ? PLATE_M : STUD_M
        low[axis] = Math.min(low[axis]!, box.min[axis]! * unit)
        high[axis] = Math.max(high[axis]!, (box.min[axis]! + box.size[axis]!) * unit)
      }
    }
    const reach = definition.wheel?.radius
    nodes.set(instance.id, {
      instance,
      mass: definition.mass,
      centre: [(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, (low[2] + high[2]) / 2],
      half: reach ? [(high[0] - low[0]) / 2, reach, reach] : [(high[0] - low[0]) / 2, (high[1] - low[1]) / 2, (high[2] - low[2]) / 2],
      wheel: Boolean(definition.wheel),
      gear: GEAR.has(definition.shape),
    })
  }
  return nodes
}

/** One joint per pair of pieces, with how many studs it has. */
export function jointsOf(connections: readonly Connection[]): Joint[] {
  const joints = new Map<string, Joint>()
  for (const connection of connections) {
    const [a, b] = [connection.a.instanceId, connection.b.instanceId].sort() as [string, string]
    const id = `${a}|${b}`
    const joint = joints.get(id) ?? { a, b, studs: 0, axle: false }
    if (connection.type === 'axle')
      joint.axle = true
    else
      joint.studs++
    joints.set(id, joint)
  }
  return [...joints.values()].sort((p, q) => p.a.localeCompare(q.a) || p.b.localeCompare(q.b))
}

function jointHold(joint: Joint, nodes: ReadonlyMap<string, Node>, config: StrengthConfiguration) {
  const locked = nodes.get(joint.a)?.gear || nodes.get(joint.b)?.gear ? config.gearHold : 1
  return (joint.axle ? config.axleHold : 0) + Math.min(joint.studs, config.studCap) * config.studHold * locked
}

/** How far a point is from a piece's box, in metres: 0 inside it. */
function distanceTo(node: Node, point: Vec3) {
  return Math.hypot(...([0, 1, 2] as const).map(axis => Math.max(0, Math.abs(point[axis] - node.centre[axis]) - node.half[axis])))
}

export interface JointLoad {
  /** The piece that would come away. */
  instanceId: string
  /** The pieces holding it. */
  heldBy: string[]
  /** What the crash asks of the joint over what it can hold. Above 1 it breaks. */
  stress: number
}

/**
 * What a knock asks of every piece's hold on the car. The car's heaviest, best connected middle stops with the car;
 * everything else is thrown on by its own weight and whatever hangs from it, and its studs have to stop it.
 */
export function jointLoads(instances: readonly PartInstance[], knock: Knock, lookup: DefinitionLookup, config: StrengthConfiguration = STRENGTH_V1): JointLoad[] {
  const nodes = nodesOf(instances, lookup)
  const joints = jointsOf(deriveConnections(instances, lookup))
  const near = new Map<string, Joint[]>()
  for (const joint of joints) {
    near.set(joint.a, [...(near.get(joint.a) ?? []), joint])
    near.set(joint.b, [...(near.get(joint.b) ?? []), joint])
  }
  const core = coreOf(nodes, near, config)
  if (!core)
    return []

  // Layers out from the core: a piece is held by its neighbours nearer the core.
  const depth = new Map<string, number>([[core, 0]])
  const order = [core]
  for (const id of order) {
    for (const joint of near.get(id) ?? []) {
      const other = joint.a === id ? joint.b : joint.a
      if (!depth.has(other)) {
        depth.set(other, depth.get(id)! + 1)
        order.push(other)
      }
    }
  }

  const speed = Math.hypot(...knock.change)
  const total = [...nodes.values()].reduce((sum, node) => sum + node.mass, 0)
  const hit = [...nodes].filter(([, node]) => distanceTo(node, knock.point) < config.knockRadius).map(([id]) => id)
  const carried = new Map<string, number>([...nodes].map(([id, node]) => [id, node.mass]))
  for (const id of hit)
    carried.set(id, carried.get(id)! + total * config.knockShare / hit.length)
  // How far up the weight on each piece is, times that weight: a stack of small bricks tips as easily as one tall one.
  const raised = new Map<string, number>([...nodes].map(([id, node]) => [id, carried.get(id)! * node.centre[1]]))

  const loads: JointLoad[] = []
  // From the outside in, so everything hanging from a piece is already on it.
  for (let i = order.length - 1; i > 0; i--) {
    const id = order[i]!
    const node = nodes.get(id)!
    const level = depth.get(id)!
    const holders = (near.get(id) ?? []).map(joint => ({ joint, other: joint.a === id ? joint.b : joint.a })).filter(({ other }) => depth.get(other)! <= level)
    // A neighbour just as far out helps, but only half as much: it is being thrown as well.
    const hold = holders.reduce((sum, { joint, other }) => sum + jointHold(joint, nodes, config) * (depth.get(other)! < level ? 1 : 0.5), 0)
    // A knock along the ground tips a tall piece off its studs; one from below only presses it on.
    const sideways = Math.hypot(knock.change[0], knock.change[2])
    const tall = 2 * (node.half[1] + Math.abs(raised.get(id)! / carried.get(id)! - node.centre[1]))
    const lever = node.gear || node.wheel ? 1 : 1 + config.leverage * tall / Math.max(STUD_M, Math.min(node.half[0], node.half[2]) * 2)
    const push = sideways * lever + Math.abs(knock.change[1]) * 0.7
    loads.push({ instanceId: id, heldBy: holders.filter(({ other }) => depth.get(other)! < level).map(({ other }) => other).sort(), stress: speed <= config.safeSpeedChange ? 0 : carried.get(id)! * push / Math.max(hold, 1e-6) })
    const inner = holders.filter(({ other }) => depth.get(other)! < level)
    const innerHold = inner.reduce((sum, { joint }) => sum + jointHold(joint, nodes, config), 0)
    for (const { joint, other } of inner) {
      const share = jointHold(joint, nodes, config) / innerHold
      carried.set(other, carried.get(other)! + carried.get(id)! * share)
      raised.set(other, raised.get(other)! + raised.get(id)! * share)
    }
  }
  return loads
}

/** The piece the rest hangs from: the one with the most held on to it, then the heaviest. */
function coreOf(nodes: ReadonlyMap<string, Node>, near: ReadonlyMap<string, Joint[]>, config: StrengthConfiguration): string | null {
  let best: { id: string, score: number } | null = null
  for (const [id, node] of nodes) {
    if (node.wheel)
      continue
    const score = (near.get(id) ?? []).reduce((sum, joint) => sum + jointHold(joint, nodes, config), 0) + node.mass
    if (!best || score > best.score + 1e-9 || (Math.abs(score - best.score) <= 1e-9 && id < best.id))
      best = { id, score }
  }
  return best?.id ?? null
}

export interface Breakage {
  /** The pieces still on the car. */
  kept: string[]
  /** Each clump that came off, still joined to itself. */
  clumps: string[][]
}

const together: Breakage = { kept: [], clumps: [] }

/** What a knock does to a car: which pieces stay, and which come off in which clumps. */
export function breakCar(instances: readonly PartInstance[], knock: Knock, lookup: DefinitionLookup, config: StrengthConfiguration = STRENGTH_V1): Breakage {
  const whole = { ...together, kept: instances.map(instance => instance.id) }
  if (Math.hypot(...knock.change) <= config.safeSpeedChange || instances.length < 2)
    return whole
  const broken = new Set<string>()
  for (const load of jointLoads(instances, knock, lookup, config)) {
    if (load.stress > 1) {
      for (const holder of load.heldBy)
        broken.add([load.instanceId, holder].sort().join('|'))
    }
  }
  if (broken.size === 0)
    return whole

  const links = jointsOf(deriveConnections(instances, lookup)).filter(joint => !broken.has(`${joint.a}|${joint.b}`))
  const next = new Map<string, string[]>(instances.map(instance => [instance.id, []]))
  for (const link of links) {
    next.get(link.a)!.push(link.b)
    next.get(link.b)!.push(link.a)
  }
  const seen = new Set<string>()
  const groups: string[][] = []
  for (const instance of instances) {
    if (seen.has(instance.id))
      continue
    const group = [instance.id]
    seen.add(instance.id)
    for (const id of group) {
      for (const other of next.get(id)!) {
        if (!seen.has(other)) {
          seen.add(other)
          group.push(other)
        }
      }
    }
    groups.push(group.sort())
  }
  const nodes = nodesOf(instances, lookup)
  const massOf = (group: readonly string[]) => group.reduce((sum, id) => sum + (nodes.get(id)?.mass ?? 0), 0)
  const wheelsOf = (group: readonly string[]) => group.filter(id => nodes.get(id)?.wheel).length
  const isBuilt = (group: readonly string[]) => group.some(id => !nodes.get(id)?.wheel) ? 1 : 0
  // The clump with the most wheels is still the car, so there is something left to drive; then the heaviest. Never a
  // wheel by itself: it would have nothing to stand on.
  groups.sort((a, b) => isBuilt(b) - isBuilt(a) || wheelsOf(b) - wheelsOf(a) || massOf(b) - massOf(a) || a[0]!.localeCompare(b[0]!))
  return { kept: groups[0]!, clumps: groups.slice(1) }
}

export interface StrengthReport {
  /** The speed (m/s) at which hitting a wall head-on first knocks something off. */
  holdsTo: number
  /** The first pieces to go, for the builder to point at. */
  weakest: string[]
  /** 0 to 5, for a row of stars. */
  stars: number
}

/** The hardest crash the check tries, m/s: a little over the fastest a car can go. */
const HARDEST = 10

/** Driving straight into a wall at a speed: the nose is what gets hit, and the car stops dead. Null for an empty car. */
export function headOn(instances: readonly PartInstance[], forward: Dir2, speed: number, lookup: DefinitionLookup): Knock | null {
  const [fx, fz] = forward
  const reach = (node: Node) => (node.centre[0] * fx + node.half[0] * Math.abs(fx)) + (node.centre[2] * fz + node.half[2] * Math.abs(fz))
  let front: Node | null = null
  for (const node of nodesOf(instances, lookup).values()) {
    if (!front || reach(node) > reach(front) + 1e-9)
      front = node
  }
  return front && {
    point: [front.centre[0] + fx * front.half[0], front.centre[1], front.centre[2] + fz * front.half[2]],
    change: [-fx * speed, 0, -fz * speed],
  }
}

/** How fast the car can hit a wall nose first before a piece comes off, and which piece that is. */
export function strengthReport(car: Pick<CarDocument, 'instances' | 'forward' | 'rootInstanceId'>, lookup: DefinitionLookup, config: StrengthConfiguration = STRENGTH_V1): StrengthReport {
  const members = new Set(vehicleAssembly(car, lookup)?.instanceIds ?? [])
  const instances = car.instances.filter(instance => members.has(instance.id))
  const knock = headOn(instances, car.forward, HARDEST, lookup)
  if (!knock || instances.length < 2)
    return { holdsTo: 0, weakest: [], stars: 0 }
  // Stress grows in step with the speed, so one sum gives the breaking speed.
  const loads = jointLoads(instances, knock, lookup, config)
  const worst = Math.max(...loads.map(load => load.stress), 1e-9)
  const holdsTo = Math.min(HARDEST, Math.max(config.safeSpeedChange, HARDEST / worst))
  return {
    holdsTo,
    weakest: worst <= 1 ? [] : loads.filter(load => load.stress > worst * 0.92).map(load => load.instanceId).sort(),
    stars: Math.max(1, Math.min(5, Math.round((holdsTo / HARDEST) * 6))),
  }
}
