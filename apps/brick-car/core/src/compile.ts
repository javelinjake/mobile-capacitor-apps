import type { AeroEstimate } from './aero'
import type { DefinitionLookup } from './catalogue'
import type { CarDocument, PartDefinition, PartInstance, WheelGroup, WheelSpec } from './types'
import type { Dir2, Vec3 } from './units'
import { estimateAero } from './aero'
import { vehicleAssembly } from './assembly'
import { absoluteBoxes } from './lattice'
import { PLATE_M, STUD_M } from './units'

/**
 * Vehicle frame used by the simulation: x to the left, y up, z forward, origin at the centre of mass. The lattice is
 * turned into it using the car's stored forward direction, never a guess from the shape.
 */
export interface CompiledWheel {
  instanceId: string
  position: Vec3
  radius: number
  width: number
  tyre: WheelSpec['tyre']
  /** How the rim is drawn. Looks only. */
  rim?: WheelSpec['rim']
  drive: boolean
  steer: boolean
  brake: boolean
  steerDirection: 1 | -1
  mass: number
}

export interface CompiledBox {
  centre: Vec3
  half: Vec3
}

export interface CompiledVehicle {
  carId: string
  revisionId: string
  partCount: number
  mass: number
  /** Where the centre of mass is, in the car's lattice-metre frame (not the vehicle frame). */
  centreOfMass: Vec3
  /** Moment of inertia about the left, up and forward axes through the centre of mass. */
  inertia: Vec3
  boxes: CompiledBox[]
  wheels: CompiledWheel[]
  aero: AeroEstimate
  dimensions: { length: number, width: number, height: number }
  /** Gap between the lowest structural solid and the ground when all wheels sit on it. */
  groundClearance: number
  /** Vertical distance from the centre of mass down to the bottom of the lowest wheel (positive). */
  restHeight: number
  /** Outermost wheel reach to each side, and front and rear, about the centre of mass. */
  support: { left: number, right: number, front: number, rear: number }
  forward: Dir2
}

export interface DriveProblem {
  code:
    | 'empty' | 'no_wheels' | 'unknown_part' | 'bad_mass'
    | 'tall' | 'unbalanced' | 'rubbing' | 'low_clearance' | 'odd_wheels' | 'no_steering' | 'no_drive'
  severity: 'blocking' | 'warning'
  message: string
  instanceId?: string
}

export type CompileResult
  = | { ok: true, vehicle: CompiledVehicle, warnings: DriveProblem[] }
    | { ok: false, problems: DriveProblem[], warnings: DriveProblem[] }

const frameOf = (forward: Dir2) => (x: number, y: number, z: number): Vec3 => [x * forward[1] - z * forward[0], y, x * forward[0] + z * forward[1]]

/** Wheels with no group of their own: brake, drive, and the wheels furthest forward steer. Free Build can change this. */
function rolesFor(instance: PartInstance, groups: readonly WheelGroup[], isFront: boolean) {
  const group = groups.find(candidate => candidate.instanceIds.includes(instance.id))
  if (group)
    return { drive: group.drive, steer: group.steer, brake: group.brake, steerDirection: group.steerDirection }
  return { drive: true, steer: isFront, brake: true, steerDirection: 1 as const }
}

function boxMass(definition: PartDefinition, cells: number, totalCells: number) {
  return definition.mass * cells / totalCells
}

export interface CompileOptions {
  /** For a wreck, or a piece knocked off a car: it is still a solid thing with a weight, wheels or not. */
  wheelsOptional?: boolean
}

export function compileVehicle(car: CarDocument, lookup: DefinitionLookup, options: CompileOptions = {}): CompileResult {
  const problems: DriveProblem[] = []
  const warnings: DriveProblem[] = []
  // A piece this version does not know cannot be placed in the connection graph, so the car waits until it is fixed.
  const missing = car.instances.filter(instance => !lookup(instance.defId, instance.defVersion))
  if (missing.length > 0) {
    return {
      ok: false,
      problems: missing.map(instance => ({ code: 'unknown_part' as const, severity: 'blocking' as const, message: 'This car uses a piece that this version of the game does not have. Remove or replace it to drive.', instanceId: instance.id })),
      warnings,
    }
  }
  const assembly = vehicleAssembly(car, lookup)
  if (!assembly || car.instances.length === 0)
    return { ok: false, problems: [{ code: 'empty', severity: 'blocking', message: 'Add some pieces to the car first.' }], warnings }

  const members = new Set(assembly.instanceIds)
  const instances = car.instances.filter(instance => members.has(instance.id))
  const toLocal = frameOf(car.forward)

  for (const instance of instances) {
    if (!lookup(instance.defId, instance.defVersion))
      problems.push({ code: 'unknown_part', severity: 'blocking', message: 'A piece in this car is missing from the catalogue.', instanceId: instance.id })
  }
  if (assembly.wheelCount === 0 && !options.wheelsOptional)
    problems.push({ code: 'no_wheels', severity: 'blocking', message: 'The car needs at least one wheel joined to it.' })
  if (problems.length > 0)
    return { ok: false, problems, warnings }

  // Mass, centre of mass and inertia from solid boxes, in lattice metres first.
  interface Lump { mass: number, centre: Vec3, size: Vec3, instance: PartInstance, definition: PartDefinition }
  const lumps: Lump[] = []
  for (const instance of instances) {
    const definition = lookup(instance.defId, instance.defVersion)!
    const boxes = absoluteBoxes(instance, definition)
    const total = boxes.reduce((sum, box) => sum + box.size[0] * box.size[1] * box.size[2], 0)
    for (const box of boxes) {
      const cells = box.size[0] * box.size[1] * box.size[2]
      const size: Vec3 = [box.size[0] * STUD_M, box.size[1] * PLATE_M, box.size[2] * STUD_M]
      lumps.push({
        mass: boxMass(definition, cells, total),
        centre: [box.min[0] * STUD_M + size[0] / 2, box.min[1] * PLATE_M + size[1] / 2, box.min[2] * STUD_M + size[2] / 2],
        size,
        instance,
        definition,
      })
    }
  }
  const mass = lumps.reduce((sum, lump) => sum + lump.mass, 0)
  if (!Number.isFinite(mass) || mass <= 0)
    return { ok: false, problems: [{ code: 'bad_mass', severity: 'blocking', message: 'The car\'s weight could not be worked out.' }], warnings }
  const com: Vec3 = [
    lumps.reduce((sum, lump) => sum + lump.mass * lump.centre[0], 0) / mass,
    lumps.reduce((sum, lump) => sum + lump.mass * lump.centre[1], 0) / mass,
    lumps.reduce((sum, lump) => sum + lump.mass * lump.centre[2], 0) / mass,
  ]
  const local = (point: Vec3): Vec3 => toLocal(point[0] - com[0], point[1] - com[1], point[2] - com[2])

  const boxes: CompiledBox[] = []
  const inertia: [number, number, number] = [0, 0, 0]
  const wheelLumps: Lump[] = []
  for (const lump of lumps) {
    const centre = local(lump.centre)
    const sizeLocal = toLocal(lump.size[0], lump.size[1], lump.size[2])
    // The size vector turns like a direction, so axes can come out negative: use magnitudes.
    const size: Vec3 = [Math.abs(sizeLocal[0]), Math.abs(sizeLocal[1]), Math.abs(sizeLocal[2])]
    if (lump.definition.wheel) {
      wheelLumps.push(lump)
    }
    else {
      boxes.push({ centre, half: [size[0] / 2, size[1] / 2, size[2] / 2] })
    }
    inertia[0] += lump.mass * ((size[1] ** 2 + size[2] ** 2) / 12 + centre[1] ** 2 + centre[2] ** 2)
    inertia[1] += lump.mass * ((size[0] ** 2 + size[2] ** 2) / 12 + centre[0] ** 2 + centre[2] ** 2)
    inertia[2] += lump.mass * ((size[0] ** 2 + size[1] ** 2) / 12 + centre[0] ** 2 + centre[1] ** 2)
  }

  // Wheels: one per wheel instance, at the middle of its hub, with the roles from its group.
  const wheelInstances = wheelLumps.map(lump => ({ lump, centre: local(lump.centre) }))
  const maxForward = Math.max(-Infinity, ...wheelInstances.map(wheel => wheel.centre[2]))
  const wheels: CompiledWheel[] = wheelInstances.map(({ lump, centre }) => {
    const roles = rolesFor(lump.instance, car.wheelGroups, Math.abs(centre[2] - maxForward) < STUD_M * 0.5)
    const spec = lump.definition.wheel!
    return {
      instanceId: lump.instance.id,
      position: centre,
      radius: spec.radius,
      width: spec.width,
      tyre: spec.tyre,
      rim: spec.rim,
      ...roles,
      mass: lump.mass,
    }
  })

  const aeroAbsolute = estimateAero(instances, car.forward, lookup)
  const comLocalFrame = toLocal(com[0], com[1], com[2])
  const aero: AeroEstimate = {
    ...aeroAbsolute,
    wings: aeroAbsolute.wings.map(wing => ({
      ...wing,
      position: [wing.position[0] - comLocalFrame[0], wing.position[1] - comLocalFrame[1], wing.position[2] - comLocalFrame[2]],
    })),
  }

  // Extents of everything in the vehicle frame.
  const mins: [number, number, number] = [Infinity, Infinity, Infinity]
  const maxs: [number, number, number] = [-Infinity, -Infinity, -Infinity]
  const grow = (centre: Vec3, half: Vec3) => {
    for (let axis = 0; axis < 3; axis++) {
      mins[axis] = Math.min(mins[axis]!, centre[axis]! - half[axis]!)
      maxs[axis] = Math.max(maxs[axis]!, centre[axis]! + half[axis]!)
    }
  }
  for (const box of boxes)
    grow(box.centre, box.half)
  for (const wheel of wheels)
    grow(wheel.position, [wheel.width / 2, wheel.radius, wheel.radius])

  const lowestBox = boxes.length > 0 ? Math.min(...boxes.map(box => box.centre[1] - box.half[1])) : 0
  const wheelBottom = wheels.length > 0 ? Math.min(...wheels.map(wheel => wheel.position[1] - wheel.radius)) : lowestBox
  const lowestSolid = boxes.length > 0 ? lowestBox : wheelBottom
  const support = wheels.length === 0
    ? { left: maxs[0], right: -mins[0], front: maxs[2], rear: -mins[2] }
    : {
        left: Math.max(...wheels.map(wheel => wheel.position[0] + wheel.width / 2)),
        right: Math.max(...wheels.map(wheel => -(wheel.position[0] - wheel.width / 2))),
        front: Math.max(...wheels.map(wheel => wheel.position[2])),
        rear: Math.max(...wheels.map(wheel => -wheel.position[2])),
      }

  const vehicle: CompiledVehicle = {
    carId: car.carId,
    revisionId: car.revisionId,
    partCount: instances.length,
    mass,
    centreOfMass: com,
    inertia,
    boxes,
    wheels,
    aero,
    dimensions: { length: maxs[2] - mins[2], width: maxs[0] - mins[0], height: maxs[1] - mins[1] },
    groundClearance: lowestSolid - wheelBottom,
    restHeight: -wheelBottom,
    support,
    forward: car.forward,
  }

  // Warnings: the car can launch, but these are worth telling the player about.
  const comHeight = -wheelBottom
  const halfTrack = Math.min(support.left, support.right)
  if (halfTrack > 0 && comHeight / halfTrack > 1.3)
    warnings.push({ code: 'tall', severity: 'warning', message: 'This car is tall and narrow. It may tip over in corners.' })
  if (wheels.length > 1 && (support.front < 0 || support.rear < 0 || support.left < 0 || support.right < 0))
    warnings.push({ code: 'unbalanced', severity: 'warning', message: 'The heavy part is outside the wheels. The car will want to tip.' })
  if (vehicle.groundClearance < 0.01)
    warnings.push({ code: 'low_clearance', severity: 'warning', message: 'The body is very close to the ground. It may scrape.' })
  if (wheels.length === 1)
    warnings.push({ code: 'odd_wheels', severity: 'warning', message: 'One wheel will not stay upright by itself.' })
  if (!wheels.some(wheel => wheel.steer))
    warnings.push({ code: 'no_steering', severity: 'warning', message: 'No wheel steers, so this car can only go straight.' })
  if (!wheels.some(wheel => wheel.drive))
    warnings.push({ code: 'no_drive', severity: 'warning', message: 'No wheel is driven. It will only roll downhill.' })
  for (const wheel of wheels) {
    const rubbing = boxes.some((box) => {
      const lateral = Math.abs(box.centre[0] - wheel.position[0]) < box.half[0] + wheel.width / 2 - 1e-6
      if (!lateral)
        return false
      const dy = Math.max(Math.abs(wheel.position[1] - box.centre[1]) - box.half[1], 0)
      const dz = Math.max(Math.abs(wheel.position[2] - box.centre[2]) - box.half[2], 0)
      return dy * dy + dz * dz < wheel.radius * wheel.radius - 1e-9
    })
    if (rubbing)
      warnings.push({ code: 'rubbing', severity: 'warning', message: 'This wheel touches the body.', instanceId: wheel.instanceId })
  }

  return { ok: true, vehicle, warnings }
}
