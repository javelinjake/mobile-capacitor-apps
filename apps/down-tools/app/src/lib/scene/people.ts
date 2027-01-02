import type { Models } from './models'
import * as THREE from 'three'

/** Someone who digs. `update` moves them on by `seconds` at `pace` (1 is steady), and says whether they hit the ground. */
export interface Worker {
  readonly group: THREE.Group
  update: (seconds: number, now: number, pace: number) => boolean
  /** Where the ground is struck, in the worker's own space. */
  readonly strikes: THREE.Vector3
}

export class Kit {
  constructor(private readonly models: Models, private readonly material: THREE.Material) {}

  part(file: 'people' | 'crew' | 'tools' | 'bits', name: string, at: readonly [number, number, number] = [0, 0, 0]): THREE.Mesh {
    const mesh = new THREE.Mesh(this.models.get(file, name), this.material)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.position.set(...at)
    return mesh
  }
}

export function approach(from: number, to: number, seconds: number, quick: number): number {
  return to + (from - to) * Math.exp(-seconds * quick)
}

export function ease(t: number): number {
  return t * t * (3 - 2 * t)
}

/** Shuts somebody's eyes for a moment every few seconds. */
export function blink(eyes: THREE.Object3D, now: number, offset: number) {
  const t = (now + offset * 1.7) % (3.1 + offset)
  eyes.scale.y = t < 0.13 ? Math.max(0.1, Math.abs(t - 0.065) / 0.065) : 1
}

const UP = new THREE.Vector3(0, 1, 0)
/** His hands, from his shoulders. */
const LOW_HAND = new THREE.Vector3(-0.030, -0.255, 0.400)
const HIGH_HAND = new THREE.Vector3(0.022, -0.075, 0.385)
const SHOULDER = 0.9
/** How long every tool is made in his hands, and how far up it he holds it. */
const TOOL_LONG = 1.05
const HOLD_AT = 0.62
/** The swing: how far the arms go back and come down, and how much of it is lifting and how much is hitting. */
const RAISED = -1.12
const DOWN = 0.2
const LIFTS = 0.5
const HITS = 0.66

export const TOOLS = 10

/** You, or Dave: two arms, a hat of some sort and something to dig with. */
export class Man implements Worker {
  readonly group = new THREE.Group()
  readonly strikes = new THREE.Vector3(0, 0, 0.42)
  private readonly all = new THREE.Group()
  private readonly arms = new THREE.Group()
  private readonly head = new THREE.Group()
  private readonly eyes: THREE.Mesh
  private readonly tool: THREE.Mesh
  private which = -1
  /** Where he is in a swing, from 0 to 1. */
  private swing = 0
  private reach = DOWN
  private cheering = 0
  private lookAway = 0

  constructor(private readonly models: Models, kit: Kit, who: 'you' | 'dave') {
    this.arms.add(kit.part('people', `${who}_arms`))
    this.arms.position.y = SHOULDER
    this.eyes = kit.part('people', 'eyes')
    this.eyes.position.y = 0
    this.head.add(kit.part('people', `${who}_head`), this.eyes)
    this.head.position.set(0, 1, 0.01)
    if (who === 'you') {
      const hat = kit.part('people', 'you_hat', [0, 0.3, 0])
      hat.rotation.x = -0.07
      this.head.add(hat)
    }
    this.tool = kit.part('tools', 'tool0')
    const along = HIGH_HAND.clone().sub(LOW_HAND).normalize()
    this.tool.quaternion.setFromUnitVectors(UP, along)
    this.tool.position.copy(LOW_HAND).addScaledVector(along, -TOOL_LONG * HOLD_AT)
    this.arms.add(this.tool)
    this.all.add(kit.part('people', `${who}_body`), this.head, this.arms)
    this.group.add(this.all)
    this.setTool(0)
  }

  setTool(which: number) {
    const next = Math.min(TOOLS - 1, Math.max(0, which))
    if (next === this.which)
      return
    this.which = next
    const geometry = this.models.get('tools', `tool${next}`)
    this.tool.geometry = geometry
    this.tool.scale.setScalar(TOOL_LONG / geometry.boundingBox!.max.y)
  }

  /** Hits the ground now, whatever he was doing. */
  strike() {
    this.swing = LIFTS
    this.cheering = 0
  }

  cheer(seconds = 1.3) {
    this.cheering = seconds
  }

  glance(way: number) {
    this.lookAway = way
  }

  update(seconds: number, now: number, pace: number): boolean {
    const before = this.swing
    this.swing += seconds * 1.25 * pace * (this.swing >= LIFTS && this.swing < HITS ? Math.max(1, 1.6 / pace) : 1)
    const hit = before < HITS && this.swing >= HITS
    this.swing %= 1
    const up = this.swing < LIFTS
      ? ease(this.swing / LIFTS)
      : this.swing < HITS ? 1 - ((this.swing - LIFTS) / (HITS - LIFTS)) ** 2 : 0
    let wanted = DOWN + (RAISED - DOWN) * up
    let hop = 0
    if (this.cheering > 0) {
      this.cheering -= seconds
      wanted = -2.5 + Math.sin(now * 16) * 0.18
      hop = Math.abs(Math.sin(now * 9)) * 0.16
    }
    this.reach = approach(this.reach, wanted, seconds, 38)
    this.arms.rotation.x = this.reach
    const bent = (this.reach - RAISED) / (DOWN - RAISED)
    this.all.rotation.x = -0.05 + bent * 0.13
    this.all.position.y = hop
    const squash = this.swing > HITS && this.cheering <= 0 ? Math.exp(-(this.swing - HITS) * 16) : 0
    this.all.scale.set(1 + squash * 0.035, 1 - squash * 0.045, 1 + squash * 0.035)
    this.head.rotation.x = 0.16 - bent * 0.06 + squash * 0.10
    this.head.rotation.y = approach(this.head.rotation.y, this.lookAway + Math.sin(now * 0.7) * 0.12, seconds, 6)
    this.head.rotation.z = Math.sin(now * 1.3) * 0.03
    blink(this.eyes, now, this.strikes.z)
    return hit && this.cheering <= 0
  }
}

/** Kneels on a cushion and goes at it with a trowel. */
export class Nan implements Worker {
  readonly group = new THREE.Group()
  readonly strikes = new THREE.Vector3(0.1, 0, 0.45)
  private readonly arm: THREE.Mesh
  private readonly other: THREE.Mesh
  private readonly head = new THREE.Group()
  private readonly eyes: THREE.Mesh
  private readonly body: THREE.Mesh
  private swing = 0.3

  constructor(kit: Kit) {
    this.body = kit.part('people', 'nan_body')
    this.arm = kit.part('people', 'nan_arm', [0.17, 0.55, 0])
    this.other = kit.part('people', 'nan_other', [-0.17, 0.55, 0])
    this.eyes = kit.part('people', 'eyes')
    this.head.add(kit.part('people', 'nan_head'), this.eyes)
    this.head.position.set(0, 0.62, 0.03)
    this.group.add(this.body, this.arm, this.other, this.head)
  }

  update(seconds: number, now: number, pace: number): boolean {
    const before = this.swing
    this.swing += seconds * 1.7 * pace
    const hit = before < 0.6 && this.swing >= 0.6
    this.swing %= 1
    const up = this.swing < 0.45 ? ease(this.swing / 0.45) : this.swing < 0.6 ? 1 - (this.swing - 0.45) / 0.15 : 0
    this.arm.rotation.x = 0.25 - up * 1.1
    this.other.rotation.x = 0.1 + up * 0.15
    this.body.rotation.x = 0.06 - up * 0.07
    this.head.rotation.x = 0.16 - up * 0.1
    this.head.rotation.y = Math.sin(now * 0.5) * 0.22
    blink(this.eyes, now, 1.1)
    return hit
  }
}

/** Leans on a road drill. It does not stop. */
export class Kev implements Worker {
  readonly group = new THREE.Group()
  readonly strikes = new THREE.Vector3(0, 0, 0.385)
  private readonly shaking = new THREE.Group()
  private readonly head = new THREE.Group()
  private readonly eyes: THREE.Mesh
  private readonly body: THREE.Mesh
  private beat = 0

  constructor(models: Models, kit: Kit) {
    this.body = kit.part('people', 'kev_body')
    this.eyes = kit.part('people', 'eyes')
    this.head.add(kit.part('people', 'kev_head'), this.eyes)
    this.head.position.set(0, 1, 0.01)
    const arms = kit.part('people', 'kev_arms', [0, SHOULDER, 0])
    const drill = kit.part('tools', 'tool8', [0, 0, 0.385])
    drill.scale.setScalar(0.72 / models.get('tools', 'tool8').boundingBox!.max.y)
    this.shaking.add(arms, drill)
    this.group.add(this.body, this.head, this.shaking)
  }

  update(seconds: number, now: number, pace: number): boolean {
    const before = this.beat
    this.beat += seconds * 3.2 * pace
    const shake = Math.sin(now * 95) * 0.011
    this.shaking.position.set(Math.sin(now * 71) * 0.004, shake, 0)
    this.body.position.y = shake * 0.35
    this.head.position.y = 1 + shake * 0.5
    this.head.rotation.x = 0.2
    this.head.rotation.y = Math.sin(now * 0.4) * 0.15
    blink(this.eyes, now, 0.6)
    return Math.floor(before) !== Math.floor(this.beat)
  }
}
