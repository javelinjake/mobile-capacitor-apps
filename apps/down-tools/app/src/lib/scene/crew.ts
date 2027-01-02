import type { CrewId } from '@ld/down-tools-core'
import type { Floor } from './floor'
import type { Models } from './models'
import type { Worker } from './people'
import { CREW_IDS } from '@ld/down-tools-core'
import { createRng } from '@ld/utils/random/rng'
import * as THREE from 'three'
import { SPOTS } from './layout'
import { Auger, Digger, Dogs, Laser, Maureen, Mole, Pile, Vac } from './machines'
import { approach, Kev, Kit, Nan } from './people'

/** How high above the floor the laser hangs. */
const LASER_HIGH = 2.3
/** Where the mole may come up: in front, clear of his feet. */
const MOLE_HILLS = [[-0.5, -0.3], [0.42, -0.28], [-0.1, -0.22], [0.62, -0.95], [-0.62, -0.85]] as const

interface Hand {
  id: CrewId
  worker: Worker
  /** From 0 to 1 as they arrive. */
  here: number
  height: number
}

/** Everybody who has been hired, at work in their own places. */
export class Crew {
  readonly group = new THREE.Group()
  private readonly hands = new Map<CrewId, Hand>()
  private readonly rng = createRng(5)
  private readonly kit: Kit

  constructor(private readonly models: Models, material: THREE.Material, private readonly floor: Floor) {
    this.kit = new Kit(models, material)
  }

  has(id: CrewId): boolean {
    return this.hands.has(id)
  }

  /** Shows exactly these. Anyone new drops in from above, unless it is the first time the hole is drawn. */
  set(ids: readonly CrewId[], floorY: number, atOnce: boolean) {
    for (const id of CREW_IDS) {
      const hand = this.hands.get(id)
      if (!ids.includes(id)) {
        if (hand)
          this.group.remove(hand.worker.group)
        this.hands.delete(id)
        continue
      }
      if (hand)
        continue
      const worker = this.make(id)
      const { x, z, turn } = SPOTS[id]
      worker.group.position.set(x, 0, z)
      worker.group.rotation.y = turn
      this.group.add(worker.group)
      this.hands.set(id, { id, worker, here: atOnce ? 1 : 0, height: floorY + (atOnce ? 0 : 3.4) })
    }
  }

  private make(id: CrewId): Worker {
    const { kit } = this
    switch (id) {
      case 'mole': {
        const mole = new Mole(kit)
        mole.onHidden = () => {
          const [x, z] = this.rng.pick(MOLE_HILLS)
          mole.group.position.x = x
          mole.group.position.z = z
        }
        return mole
      }
      case 'dogs': return new Dogs(kit)
      case 'nan': return new Nan(kit)
      case 'vac': return new Vac(kit, { left: -0.85, right: 0.85, near: -0.28, far: -1.75 })
      case 'kev': return new Kev(this.models, kit)
      case 'digger': return new Digger(kit)
      case 'pile': return new Pile(kit)
      case 'auger': return new Auger(kit)
      case 'laser': return new Laser(kit)
      case 'maureen': return new Maureen(kit)
    }
  }

  /** `hit` hears where each of them strikes the ground. */
  update(seconds: number, now: number, pace: number, floorY: number, hit: (id: CrewId, at: THREE.Vector3) => void) {
    for (const hand of this.hands.values()) {
      const { worker, id } = hand
      const { position } = worker.group
      hand.here = Math.min(1, hand.here + seconds * 1.6)
      const ground = id === 'laser' ? floorY + LASER_HIGH : this.floor.height(position.x, position.z)
      hand.height = approach(hand.height, ground, seconds, hand.here < 1 ? 5 : 13)
      position.y = hand.height
      if (worker instanceof Laser)
        worker.drop = position.y - floorY
      if (worker.update(seconds, now, pace) && hand.here === 1)
        hit(id, worker.group.localToWorld(worker.strikes.clone()))
    }
  }

  /** Where one of them is, for a word over their head. */
  where(id: CrewId): THREE.Vector3 | null {
    return this.hands.get(id)?.worker.group.position.clone() ?? null
  }
}
