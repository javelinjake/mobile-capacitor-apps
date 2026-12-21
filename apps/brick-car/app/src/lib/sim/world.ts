import type { Collider, RigidBody, World } from '@dimforge/rapier3d-compat'
import type { PhysicsConfiguration, StaticBox, SurfaceId } from '@ld/brick-car-core'
import type { Rapier } from './rapier'

/**
 * The physics world plus a record of which surface each piece of ground is made of. A wheel looks up the surface of
 * whatever its ray hits, so one car can straddle tile and mud.
 */
export class SimWorld {
  readonly world: World
  private readonly surfaces = new Map<number, SurfaceId>()
  private readonly solids = new Map<number, 'wall' | 'prop'>()
  private readonly statics: Collider[] = []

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

  surfaceOf(collider: Collider): SurfaceId {
    return this.surfaces.get(collider.handle) ?? 'plastic'
  }

  /** 'wall' or 'prop' when this collider is one the car should not touch, otherwise null (ground and ramps). */
  solidKindOf(collider: Collider): 'wall' | 'prop' | null {
    return this.solids.get(collider.handle) ?? null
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
