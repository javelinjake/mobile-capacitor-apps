import type { Kit, Worker } from './people'
import * as THREE from 'three'
import { PALETTE } from './palette'
import { approach, ease } from './people'

/** Two dogs, one either side of the same hole. */
export class Dogs implements Worker {
  readonly group = new THREE.Group()
  readonly strikes = new THREE.Vector3(0, 0, 0.3)
  private readonly dogs: { all: THREE.Group, head: THREE.Mesh, legs: THREE.Mesh[], tail: THREE.Mesh, offset: number }[]
  private beat = 0

  constructor(kit: Kit) {
    this.dogs = [[0.02, 0, 0], [-0.34, -0.34, 0.5]].map(([x, z, turn], n) => {
      const all = new THREE.Group()
      const head = kit.part('crew', 'dog_head', [0, 0.27, 0.34])
      const legs = [-1, 1].map(side => kit.part('crew', 'dog_leg', [side * 0.075, 0.17, 0.27]))
      const tail = kit.part('crew', 'dog_tail', [0, 0.27, -0.36])
      all.add(kit.part('crew', 'dog_body'), head, ...legs, tail)
      all.position.set(x!, 0, z!)
      all.rotation.y = turn!
      all.scale.setScalar(n === 0 ? 1.05 : 0.86)
      this.group.add(all)
      return { all, head, legs, tail, offset: n * 0.37 }
    })
  }

  update(seconds: number, now: number, pace: number): boolean {
    const before = this.beat
    this.beat += seconds * 3.6 * pace
    for (const { all, head, legs, tail, offset } of this.dogs) {
      const t = (this.beat + offset) * Math.PI
      legs.forEach((leg, side) => {
        leg.rotation.x = -0.5 + Math.sin(t * 2 + side * Math.PI) * 0.75
      })
      head.rotation.x = 0.42 + Math.sin(t * 2) * 0.08
      head.rotation.z = Math.sin(now * 2.1 + offset * 9) * 0.10
      tail.rotation.z = Math.sin(now * 15 + offset * 7) * 0.6
      all.position.y = Math.abs(Math.sin(t * 2)) * 0.014
    }
    return Math.floor(before) !== Math.floor(this.beat)
  }
}

/** Comes up where it likes, has a dig, and goes down again. */
export class Mole implements Worker {
  readonly group = new THREE.Group()
  readonly strikes = new THREE.Vector3(0, 0, 0.1)
  private readonly all = new THREE.Group()
  private readonly paws: THREE.Mesh[]
  private cycle = 0
  /** Called while it is out of sight, to have it come up somewhere else. */
  onHidden: (() => void) | null = null

  constructor(kit: Kit) {
    this.paws = [-1, 1].map(side => kit.part('crew', 'mole_paw', [side * 0.16, 0.06, 0.13]))
    this.all.add(kit.part('crew', 'mole'), ...this.paws)
    this.group.add(this.all)
  }

  update(seconds: number, now: number, pace: number): boolean {
    const before = this.cycle
    this.cycle += seconds * (0.22 + 0.1 * pace)
    if (this.cycle >= 1) {
      this.cycle %= 1
      this.onHidden?.()
    }
    const up = this.cycle < 0.12 ? ease(this.cycle / 0.12) : this.cycle > 0.88 ? ease((1 - this.cycle) / 0.12) : 1
    this.all.position.y = -0.42 * (1 - up)
    this.all.rotation.y = Math.sin(now * 1.1) * 0.35
    this.all.rotation.z = Math.sin(now * 7 * pace) * 0.05
    this.paws.forEach((paw, side) => {
      paw.rotation.x = -0.7 + Math.sin(now * 11 * pace + side * Math.PI) * 0.7
    })
    return up === 1 && Math.floor(before * 14) !== Math.floor(this.cycle * 14)
  }
}

/** Trundles about looking pleased, sucking up the crumbs. */
export class Vac implements Worker {
  readonly group = new THREE.Group()
  readonly strikes = new THREE.Vector3(0, 0, 0.25)
  private readonly brushes: THREE.Mesh[]
  private readonly body: THREE.Mesh
  private beat = 0

  constructor(kit: Kit, private readonly bounds: { left: number, right: number, near: number, far: number }) {
    this.body = kit.part('crew', 'vac')
    this.brushes = [-1, 1].map(side => kit.part('crew', 'vac_brush', [side * 0.17, 0.02, 0.19]))
    this.group.add(this.body, ...this.brushes)
  }

  update(seconds: number, now: number, pace: number): boolean {
    const before = this.beat
    this.beat += seconds * 2 * pace
    const { left, right, near, far } = this.bounds
    // Round and round in a figure of eight, looking where it is going.
    const t = this.beat * 0.34
    const spot = (at: number) => [THREE.MathUtils.lerp(left, right, Math.sin(at) * 0.5 + 0.5), THREE.MathUtils.lerp(far, near, Math.sin(at * 2) * 0.5 + 0.5)] as const
    const [x, z] = spot(t)
    const [nextX, nextZ] = spot(t + 0.05)
    this.group.position.x = x
    this.group.position.z = z
    this.group.rotation.y = Math.atan2(nextX - x, nextZ - z)
    this.body.position.y = Math.abs(Math.sin(now * 13)) * 0.007
    this.brushes.forEach((brush, side) => {
      brush.rotation.y += seconds * 12 * (side ? 1 : -1)
    })
    return Math.floor(before) !== Math.floor(this.beat)
  }
}

/** A little digger: reaches out, scoops, swings round and tips it. */
export class Digger implements Worker {
  readonly group = new THREE.Group()
  readonly strikes = new THREE.Vector3(0.1, 0, 0.85)
  private readonly cab = new THREE.Group()
  private readonly boom = new THREE.Group()
  private readonly stick = new THREE.Group()
  private readonly scoop: THREE.Mesh
  private cycle = 0

  constructor(kit: Kit) {
    this.scoop = kit.part('crew', 'digger_scoop', [0, -0.46, 0.2])
    this.stick.add(kit.part('crew', 'digger_stick'), this.scoop)
    this.stick.position.set(0, 0.44, 0.42)
    this.boom.add(kit.part('crew', 'digger_boom'), this.stick)
    this.boom.position.set(0.1, 0.2, 0.26)
    this.cab.add(kit.part('crew', 'digger_cab'), this.boom)
    this.cab.position.y = 0.22
    this.group.add(kit.part('crew', 'digger_tracks'), this.cab)
  }

  update(seconds: number, now: number, pace: number): boolean {
    const before = this.cycle
    this.cycle = (this.cycle + seconds * 0.55 * pace) % 1
    const t = this.cycle
    // Down and out, curl in, lift and turn, tip, and back.
    const key = (a: number, b: number) => ease(THREE.MathUtils.clamp((t - a) / (b - a), 0, 1))
    const dig = key(0, 0.22) - key(0.42, 0.62)
    const curl = key(0.18, 0.42) - key(0.68, 0.8)
    const turn = key(0.5, 0.68) - key(0.84, 1)
    this.boom.rotation.x = approach(this.boom.rotation.x, -0.22 + dig * 0.5, seconds, 20)
    this.stick.rotation.x = -0.35 + curl * 0.85
    this.scoop.rotation.x = -0.5 + curl * 1.5
    this.cab.rotation.y = turn * 0.85
    this.cab.position.y = 0.22 + Math.sin(now * 50) * 0.003
    return before < 0.22 && t >= 0.22
  }
}

/** Drops a ton on a stake. */
export class Pile implements Worker {
  readonly group = new THREE.Group()
  readonly strikes = new THREE.Vector3(0, 0, 0.1)
  private readonly weight: THREE.Mesh
  private readonly frame: THREE.Mesh
  private cycle = 0

  constructor(kit: Kit) {
    this.frame = kit.part('crew', 'pile_frame')
    this.weight = kit.part('crew', 'pile_weight', [0, 0.45, 0.02])
    this.group.add(this.frame, this.weight, kit.part('crew', 'pile', [0, 0.3, 0.02]))
  }

  update(seconds: number, _now: number, pace: number): boolean {
    const before = this.cycle
    this.cycle = (this.cycle + seconds * 0.62 * pace) % 1
    const t = this.cycle
    const high = t < 0.72 ? ease(t / 0.72) : Math.max(0, 1 - ((t - 0.72) / 0.13) ** 2)
    this.weight.position.y = 0.45 + high * 0.8
    const jolt = t > 0.85 ? Math.exp(-(t - 0.85) * 40) : 0
    this.frame.position.y = jolt * 0.02
    return before < 0.85 && t >= 0.85
  }
}

/** A great big corkscrew. */
export class Auger implements Worker {
  readonly group = new THREE.Group()
  readonly strikes = new THREE.Vector3(0, 0, 0.1)
  private readonly screw: THREE.Mesh
  private beat = 0

  constructor(kit: Kit) {
    this.screw = kit.part('crew', 'auger_screw', [0, 0, -0.02])
    this.group.add(kit.part('crew', 'auger_frame'), this.screw)
  }

  update(seconds: number, now: number, pace: number): boolean {
    const before = this.beat
    this.beat += seconds * 2.4 * pace
    this.screw.rotation.y -= seconds * 7 * pace
    this.screw.position.y = -0.06 + Math.sin(now * 1.4) * 0.05
    return Math.floor(before) !== Math.floor(this.beat)
  }
}

/** Hangs on the back wall and draws on the floor with a pink beam. */
export class Laser implements Worker {
  readonly group = new THREE.Group()
  readonly strikes = new THREE.Vector3(0, 0, 0)
  private readonly gun = new THREE.Group()
  private readonly beam: THREE.Mesh
  private beat = 0
  /** How far below the gun the floor is. */
  drop = 2

  constructor(kit: Kit) {
    const shape = new THREE.CylinderGeometry(0.03, 0.05, 1, 10, 1, true)
    shape.translate(0, -0.5, 0)
    this.beam = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ color: new THREE.Color(PALETTE.beam).multiplyScalar(1.6), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }))
    this.beam.position.y = -0.12
    this.gun.add(kit.part('crew', 'laser_gun'), this.beam)
    this.group.add(kit.part('crew', 'laser_mount'), this.gun)
  }

  update(seconds: number, now: number, pace: number): boolean {
    const before = this.beat
    this.beat += seconds * 5 * pace
    const t = now * 0.9 * pace
    this.gun.rotation.set(-0.22 + Math.sin(t) * 0.22, 0, Math.sin(t * 1.7) * 0.28)
    const long = this.drop / (Math.cos(this.gun.rotation.x) * Math.cos(this.gun.rotation.z))
    this.beam.scale.set(0.8 + Math.sin(now * 60) * 0.25, long, 0.8 + Math.sin(now * 47) * 0.25)
    const way = new THREE.Vector3(0, -long, 0).applyEuler(this.gun.rotation)
    this.strikes.copy(way)
    return Math.floor(before) !== Math.floor(this.beat)
  }
}

/** The tunnel boring machine. Somebody gave her eyelashes. */
export class Maureen implements Worker {
  readonly group = new THREE.Group()
  readonly strikes = new THREE.Vector3(0, 0, 0.6)
  private readonly cutter: THREE.Mesh
  private readonly body: THREE.Mesh
  private beat = 0

  constructor(kit: Kit) {
    this.cutter = kit.part('crew', 'maureen_cutter')
    this.body = kit.part('crew', 'maureen_body')
    this.group.add(this.cutter, this.body)
    this.group.scale.setScalar(0.9)
  }

  update(seconds: number, now: number, pace: number): boolean {
    const before = this.beat
    this.beat += seconds * 4 * pace
    this.cutter.rotation.y += seconds * 5 * pace
    this.body.position.set(Math.sin(now * 31) * 0.006, Math.abs(Math.sin(now * 23)) * 0.01, 0)
    this.body.rotation.y = Math.sin(now * 0.8) * 0.16
    return Math.floor(before) !== Math.floor(this.beat)
  }
}
