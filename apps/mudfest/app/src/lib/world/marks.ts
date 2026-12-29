import type { Mark, Weekend } from '@ld/mudfest-core'
import type { Materials } from './shapes'
import { GW, openMiddle, TROUBLES } from '@ld/mudfest-core'
import { Group } from 'three'
import { PALETTE } from './palette'
import { Model } from './shapes'
import { DECK } from './showstage'
import { STALLS } from './stalls'

const { sheep, ink, white, pink, yellow, black, red, wood, badger, canvas, steel, chip } = PALETTE

/** What today's troubles have left about the place: a badger behind a rope, a cow on the stage, a gazebo in a hedge. */
export class Marks {
  readonly group = new Group()
  private readonly made = new Map<Mark | 'flock' | 'flying', Group>()

  constructor(private readonly materials: Materials) {}

  clear() {
    for (const one of this.made.values()) {
      one.traverse((child) => {
        if ('geometry' in child)
          (child.geometry as { dispose: () => void }).dispose()
      })
    }
    this.made.clear()
    this.group.clear()
  }

  private get(key: Mark | 'flock' | 'flying', make: () => Group): Group {
    let one = this.made.get(key)
    if (!one) {
      one = make()
      this.made.set(key, one)
      this.group.add(one)
    }
    return one
  }

  update(w: Weekend, now: number, moves: boolean) {
    const live = w.phase === 'live'
    for (const one of this.made.values())
      one.visible = false
    if (!live)
      return
    const time = moves ? now : 0
    // While a trouble waits for its answer, the thing it is about is already there to look at.
    const asking = TROUBLES[w.asking]?.id
    const has = (mark: Mark) => w.marks.includes(mark) || asking === mark
    const den = asking === 'badger' ? openMiddle(w) : w.holes.length > 0 ? [w.holes[0]! % GW, Math.floor(w.holes[0]! / GW)] as const : null
    if (has('badger') && den) {
      const one = this.get('badger', () => this.badger())
      one.visible = true
      one.position.set(den[0] + 0.5, 0, den[1] + 0.5)
      one.children[0]!.position.y = -0.1 + Math.max(0, Math.sin(time * 0.9)) * 0.22
    }
    if (has('cow') || asking === 'farmer') {
      const one = this.get('cow', () => cow().build(this.materials))
      one.visible = true
      if (asking === 'farmer')
        one.position.set(0.7, 0, 8.2)
      else
        one.position.set(10.6, DECK, 2.3)
      one.rotation.set(0, -0.5 + Math.sin(time * 1.1) * 0.12, 0)
    }
    if (has('dog')) {
      const one = this.get('dog', () => dog().build(this.materials))
      one.visible = true
      one.position.set(7.5 + Math.sin(time * 1.7) * 2.8, DECK + Math.abs(Math.sin(time * 9)) * 0.1, 2.6)
      one.rotation.y = Math.cos(time * 1.7) > 0 ? 0 : Math.PI
    }
    if (has('wedding')) {
      const one = this.get('wedding', () => arch().build(this.materials))
      one.visible = true
      if (asking === 'wedding')
        one.position.set(7.5, 0, 17.8)
      else
        one.position.set(12.9, 0, 5)
    }
    if (w.marks.includes('gazebo')) {
      const one = this.get('gazebo', () => gazebo().build(this.materials))
      one.visible = true
      one.position.set(-0.35, 0.7, 8.6)
      one.rotation.set(2.6, 0.4, 0.3)
    }
    if (has('rival')) {
      const one = this.get('rival', () => STALLS.chips().build(this.materials))
      one.visible = true
      one.position.set(10.9, 0, 21.2)
      one.rotation.y = Math.PI
    }
    const flying = asking === 'gazebo' ? { x: 2.4, y: 8.6, done: 0 } : w.jobs.find(({ type }) => type === 'gazebo')
    if (flying) {
      const one = this.get('flying', () => gazebo().build(this.materials))
      one.visible = true
      const loose = flying.done > 0 ? 0.15 : 1
      one.position.set(flying.x + Math.sin(time * 1.3) * loose, 0.1 + loose * (0.8 + Math.sin(time * 2.1) * 0.3), flying.y + Math.cos(time * 1.1) * loose * 0.6)
      one.rotation.set(Math.sin(time * 1.9) * 0.4 * loose, time * 0.6 * loose, Math.sin(time * 2.3) * 0.35 * loose)
    }
    const loose = w.jobs.find(({ type }) => type === 'sheep')
    if (has('zoo') || loose || asking === 'sheep') {
      const flock = this.get('flock', () => this.flock())
      flock.visible = true
      flock.position.set(loose?.x ?? 8, 0, loose?.y ?? 12)
      flock.children.forEach((one, i) => {
        const a = time * (0.22 + (i % 3) * 0.05) + i * 2.4
        const r = 0.7 + (i % 3) * 0.75
        one.position.set(Math.cos(a) * r * 1.5, Math.abs(Math.sin(time * 5 + i)) * 0.05, Math.sin(a) * r)
        one.rotation.y = -a - Math.PI / 2
      })
    }
  }

  private flock(): Group {
    const flock = new Group()
    for (let i = 0; i < 7; i++)
      flock.add(sheepShape(i === 3).build(this.materials, false))
    return flock
  }

  private badger(): Group {
    const group = new Group()
    const head = new Model()
    head.ball(0.24, 0, 0.2, 0, badger, { sz: 1.15 })
    head.ball(0.1, 0, 0.17, 0.26, ink)
    for (const side of [-1, 1]) {
      head.box(0.08, 0.2, 0.36, side * 0.11, 0.2, 0.06, ink, { rz: side * -0.3 })
      head.ball(0.06, side * 0.17, 0.41, -0.05, ink)
      head.ball(0.035, side * 0.1, 0.3, 0.2, white, { lit: true })
    }
    group.add(head.build(this.materials))
    const rope = new Model()
    rope.cone(0.62, 0.26, 0, -0.05, 0, PALETTE.mud, { sides: 16 })
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2
      const b = (i + 1) / 6 * Math.PI * 2
      const [ax, az, bx, bz] = [Math.cos(a) * 0.72, Math.sin(a) * 0.72, Math.cos(b) * 0.72, Math.sin(b) * 0.72]
      rope.tube(0.03, 0.03, 0.62, ax, 0, az, i % 2 ? white : red, { sides: 6 })
      rope.pole([ax, 0.54, az], [bx, 0.54, bz], 0.018, yellow)
    }
    group.add(rope.build(this.materials))
    return group
  }
}

function sheepShape(dark: boolean): Model {
  const model = new Model()
  const wool = dark ? 0x3A3432 : sheep
  model.ball(0.26, 0, 0.42, 0, wool, { sx: 1.35, fine: false })
  for (const [x, y, z] of [[-0.2, 0.52, 0.1], [0.1, 0.56, -0.08], [-0.05, 0.54, 0.12], [0.24, 0.48, 0.06]] as const)
    model.ball(0.15, x, y, z, wool, { fine: false })
  model.ball(0.12, 0.42, 0.52, 0, ink, { sx: 1.3 })
  for (const side of [-1, 1]) {
    model.ball(0.05, 0.36, 0.58, side * 0.13, ink, { sz: 1.6 })
    for (const x of [-0.2, 0.2])
      model.tube(0.035, 0.035, 0.24, x, 0, side * 0.12, ink, { sides: 6 })
  }
  return model
}

function cow(): Model {
  const model = new Model()
  model.box(0.98, 0.46, 0.46, 0, 0.36, 0, white, { round: 0.16 })
  model.box(0.36, 0.3, 0.48, -0.22, 0.5, 0, black, { round: 0.1 })
  model.box(0.22, 0.2, 0.48, 0.26, 0.38, 0, black, { round: 0.08 })
  model.box(0.32, 0.32, 0.32, 0.62, 0.66, 0, white, { round: 0.1 })
  model.box(0.14, 0.18, 0.28, 0.78, 0.66, 0, pink, { round: 0.06 })
  for (const side of [-1, 1]) {
    model.ball(0.03, 0.72, 0.9, side * 0.1, ink)
    model.box(0.06, 0.08, 0.18, 0.54, 0.88, side * 0.22, black, { round: 0.03 })
    for (const x of [-0.36, 0.34])
      model.tube(0.065, 0.06, 0.4, x, 0, side * 0.14, white, { sides: 8 })
  }
  return model
}

function dog(): Model {
  const model = new Model()
  model.box(0.5, 0.22, 0.2, 0, 0.2, 0, chip, { round: 0.08 })
  model.ball(0.15, 0.32, 0.46, 0, chip)
  model.box(0.16, 0.1, 0.12, 0.45, 0.38, 0, white, { round: 0.04 })
  model.ball(0.035, 0.54, 0.46, 0, ink)
  model.pole([-0.24, 0.36, 0], [-0.4, 0.56, 0], 0.035, chip)
  for (const side of [-1, 1]) {
    model.box(0.07, 0.17, 0.05, 0.26, 0.4, side * 0.14, wood, { round: 0.02 })
    for (const x of [-0.18, 0.18])
      model.tube(0.035, 0.035, 0.22, x, 0, side * 0.07, chip, { sides: 6 })
  }
  return model
}

/** Flowers over a wedding that had booked the field next door. */
function arch(): Model {
  const model = new Model()
  for (let i = 0; i <= 18; i++) {
    const a = i / 18 * Math.PI
    model.ball(0.13, -Math.cos(a) * 0.7, 0.75 + Math.sin(a) * 0.75, 0, i % 3 === 0 ? pink : i % 3 === 1 ? white : PALETTE.hedgeLight, { fine: false })
  }
  for (const side of [-1, 1])
    model.tube(0.06, 0.06, 0.8, side * 0.7, 0, 0, white, { sides: 8 })
  return model
}

function gazebo(): Model {
  const model = new Model()
  model.cone(1, 0.5, 0, 1.05, 0, canvas, { sides: 4, ry: Math.PI / 4 })
  for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]] as const)
    model.tube(0.03, 0.03, 1.08, x, 0, z, steel, { sides: 6 })
  return model
}
