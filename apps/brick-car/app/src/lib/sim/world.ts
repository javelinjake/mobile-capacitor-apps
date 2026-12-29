import type { Collider, RigidBody, World } from '@dimforge/rapier3d-compat'
import type { LooseThing, PhysicsConfiguration, StaticBox, SurfaceId } from '@ld/brick-car-core'
import type { Rapier } from './rapier'
import type { Quat, V3 } from './vec'
import { quatFromYaw, rotate } from './vec'

export interface BodyPose {
  position: V3
  rotation: Quat
}

/** How far (m) or how much (the up direction's height) a loose thing has to have moved to count as knocked over. */
const TOPPLED = { distance: 0.35, up: 0.75 }

/**
 * The physics world plus a record of which surface each piece of ground is made of. A wheel looks up the surface of
 * whatever its ray hits, so one car can straddle tile and mud. It also holds the loose things a car can knock about.
 */
export class SimWorld {
  readonly world: World
  private readonly surfaces = new Map<number, SurfaceId>()
  private readonly solids = new Map<number, 'wall' | 'prop'>()
  private readonly statics: Collider[] = []
  private readonly loose: Array<{ thing: LooseThing, body: RigidBody }> = []

  constructor(readonly rapier: Rapier, private readonly config: Pick<PhysicsConfiguration, 'gravity' | 'tickHz' | 'ground'>) {
    this.world = new rapier.World({ x: 0, y: -config.gravity, z: 0 })
    this.world.timestep = 1 / config.tickHz
  }

  addStaticBox(box: StaticBox): Collider {
    const R = this.rapier
    const [rx, ry, rz, rw] = box.rotation ?? [0, 0, 0, 1]
    const description = R.ColliderDesc.cuboid(box.half[0], box.half[1], box.half[2])
      .setTranslation(box.centre[0], box.centre[1], box.centre[2])
      .setRotation({ x: rx, y: ry, z: rz, w: rw })
      .setFriction(this.config.ground.friction)
      .setRestitution(this.config.ground.restitution)
    const collider = this.world.createCollider(description)
    this.surfaces.set(collider.handle, box.surface)
    if (box.solid)
      this.solids.set(collider.handle, box.solid)
    this.statics.push(collider)
    return collider
  }

  /** A toy brick or a ball that moves when it is hit. */
  addLoose(thing: LooseThing) {
    const R = this.rapier
    const [x, y, z, w] = quatFromYaw(thing.yaw ?? 0)
    const body = this.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...thing.at).setRotation({ x, y, z, w }).setLinearDamping(0.1).setAngularDamping(thing.kind === 'ball' ? 0.6 : 0.4).setCcdEnabled(true))
    const shape = thing.kind === 'ball' ? R.ColliderDesc.ball(thing.half[0]) : R.ColliderDesc.cuboid(...thing.half)
    this.world.createCollider(shape.setMass(thing.mass).setFriction(0.5).setRestitution(thing.kind === 'ball' ? 0.55 : 0.1), body)
    this.loose.push({ thing, body })
  }

  /** Where every loose thing is now, in the order they were added. */
  loosePoses(): BodyPose[] {
    return this.loose.map(({ body }) => poseOf(body))
  }

  /** How many toy bricks have been knocked over or moved. */
  toppled(): number {
    return this.loose.filter(({ thing, body }) => {
      if (thing.kind !== 'brick')
        return false
      const { position, rotation } = poseOf(body)
      return Math.hypot(position[0] - thing.at[0], position[1] - thing.at[1], position[2] - thing.at[2]) > TOPPLED.distance || rotate(rotation, [0, 1, 0])[1] < TOPPLED.up
    }).length
  }

  surfaceOf(collider: Collider): SurfaceId {
    return this.surfaces.get(collider.handle) ?? 'plastic'
  }

  /** 'wall' or 'prop' when this collider is one the car should not touch, otherwise null (ground and ramps). */
  solidKindOf(collider: Collider): 'wall' | 'prop' | null {
    return this.solids.get(collider.handle) ?? null
  }

  /** The first thing between two points that does not move, as a share of the way there: 1 when nothing is in the way. */
  clearTo(from: V3, to: V3): number {
    const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
    const length = Math.hypot(dx, dy, dz)
    if (length < 1e-4)
      return 1
    const ray = new this.rapier.Ray({ x: from[0], y: from[1], z: from[2] }, { x: dx / length, y: dy / length, z: dz / length })
    const hit = this.world.castRay(ray, length, true, this.rapier.QueryFilterFlags.ONLY_FIXED)
    return hit ? Math.max(0, (hit.timeOfImpact - 0.15) / length) : 1
  }

  /** How far ahead (level, along the way it is going) the next wall or prop is, up to 6 m. 99 when there is none. */
  hazardAhead(from: V3, velocity: V3): number {
    const speed = Math.hypot(velocity[0], velocity[2])
    const ray = new this.rapier.Ray({ x: from[0], y: from[1], z: from[2] }, { x: velocity[0] / speed, y: 0, z: velocity[2] / speed })
    const hit = this.world.castRay(ray, 6, true, this.rapier.QueryFilterFlags.ONLY_FIXED)
    return hit && this.solidKindOf(hit.collider) ? hit.timeOfImpact : 99
  }

  removeBody(body: RigidBody) {
    this.world.removeRigidBody(body)
  }

  step(dt: number) {
    this.world.timestep = dt
    this.world.step()
  }

  destroy() {
    this.world.free()
  }
}

export function poseOf(body: RigidBody): BodyPose {
  const t = body.translation()
  const r = body.rotation()
  return { position: [t.x, t.y, t.z], rotation: [r.x, r.y, r.z, r.w] }
}
