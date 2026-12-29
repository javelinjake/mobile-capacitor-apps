import type { JobType, Weekend } from '@ld/mudfest-core'
import { CanvasTexture, Group, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, Sprite, SpriteMaterial, SRGBColorSpace } from 'three'
import { PALETTE } from './palette'

const css = (colour: number) => `#${colour.toString(16).padStart(6, '0')}`
const SIZE = 128
const MOST_SIGNS = 10
const MOST_HANDS = 8

type Draw = (pen: CanvasRenderingContext2D) => void

function picture(draw: Draw): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const pen = canvas.getContext('2d')
  if (pen) {
    pen.lineJoin = 'round'
    pen.lineCap = 'round'
    draw(pen)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.minFilter = LinearFilter
  texture.generateMipmaps = false
  return texture
}

function shape(pen: CanvasRenderingContext2D, points: readonly number[], close = true) {
  pen.beginPath()
  for (let i = 0; i < points.length; i += 2)
    pen.lineTo(points[i]!, points[i + 1]!)
  if (close)
    pen.closePath()
}

/** What is on each yellow sign, drawn in black in the middle of it. */
const ICONS: Record<JobType, Draw> = {
  loos: (pen) => {
    // A plunger.
    pen.fillRect(60, 26, 8, 40)
    pen.beginPath()
    pen.arc(64, 84, 20, Math.PI, 0)
    pen.fill()
    pen.fillRect(41, 82, 46, 8)
  },
  straw: (pen) => {
    for (const [x0, y0, x1, y1] of [[46, 84, 60, 38], [56, 86, 66, 34], [68, 86, 66, 36], [80, 84, 72, 40]] as const) {
      shape(pen, [x0, y0, x1, y1], false)
      pen.stroke()
    }
    pen.fillRect(48, 60, 32, 8)
  },
  power: (pen) => {
    shape(pen, [72, 26, 42, 68, 60, 68, 54, 98, 86, 54, 67, 54])
    pen.fill()
  },
  barrel: (pen) => {
    shape(pen, [46, 34, 82, 34, 88, 62, 82, 90, 46, 90, 40, 62])
    pen.fill()
    pen.fillStyle = css(PALETTE.yellow)
    pen.fillRect(38, 46, 52, 5)
    pen.fillRect(38, 74, 52, 5)
  },
  sheep: (pen) => {
    for (const [x, y, r] of [[52, 56, 14], [68, 50, 15], [80, 60, 13], [64, 66, 16]] as const) {
      pen.beginPath()
      pen.arc(x, y, r, 0, 7)
      pen.fill()
    }
    pen.fillRect(50, 74, 7, 18)
    pen.fillRect(74, 74, 7, 18)
  },
  gazebo: (pen) => {
    shape(pen, [64, 30, 96, 56, 32, 56])
    pen.fill()
    pen.fillRect(38, 56, 6, 34)
    pen.fillRect(84, 56, 6, 34)
  },
  move: (pen) => {
    shape(pen, [30, 62, 50, 42, 50, 54, 78, 54, 78, 42, 98, 62, 78, 82, 78, 70, 50, 70, 50, 82])
    pen.fill()
  },
}

function signPicture(icon: Draw) {
  return picture((pen) => {
    pen.fillStyle = css(PALETTE.ink)
    shape(pen, [64, 2, 126, 60, 64, 118, 2, 60])
    pen.fill()
    pen.fillStyle = css(PALETTE.yellow)
    shape(pen, [64, 11, 116, 60, 64, 109, 12, 60])
    pen.fill()
    pen.fillStyle = css(PALETTE.ink)
    pen.strokeStyle = css(PALETTE.ink)
    pen.lineWidth = 6
    icon(pen)
  })
}

/** An open hand on a pink spot, pointing down at whoever is stuck. */
function handPicture() {
  return picture((pen) => {
    pen.fillStyle = css(PALETTE.white)
    pen.beginPath()
    pen.arc(64, 54, 52, 0, 7)
    pen.fill()
    shape(pen, [38, 94, 90, 94, 64, 126])
    pen.fill()
    pen.fillStyle = css(PALETTE.pink)
    pen.beginPath()
    pen.arc(64, 54, 44, 0, 7)
    pen.fill()
    pen.fillStyle = css(PALETTE.white)
    pen.strokeStyle = css(PALETTE.white)
    pen.lineWidth = 11
    for (const [x0, y0, x1, y1] of [[48, 58, 43, 34], [58, 54, 56, 25], [69, 54, 70, 25], [79, 58, 83, 35], [46, 70, 32, 58]] as const) {
      shape(pen, [x0, y0, x1, y1], false)
      pen.stroke()
    }
    pen.beginPath()
    pen.roundRect(42, 52, 43, 34, 13)
    pen.fill()
  })
}

/** Yellow signs over jobs, pink hands over anybody stuck, and a ring that fills while a crew works. */
export class Signs {
  readonly group = new Group()
  private readonly pictures = new Map<JobType, SpriteMaterial>()
  private readonly signs: Sprite[] = []
  private readonly hands: Sprite[] = []
  private readonly hand: SpriteMaterial
  private readonly bars: { back: Mesh, front: Mesh }[] = []
  private readonly barBack = new MeshBasicMaterial({ color: PALETTE.ink, depthTest: false, transparent: true, fog: false })
  private readonly barFront = new MeshBasicMaterial({ color: PALETTE.yellow, depthTest: false, transparent: true, fog: false })
  private readonly quad = new PlaneGeometry(1, 1).translate(0.5, 0, 0)

  constructor() {
    const material = (map: CanvasTexture) => new SpriteMaterial({ map, depthTest: false, depthWrite: false, fog: false, toneMapped: false })
    for (const type of Object.keys(ICONS) as JobType[])
      this.pictures.set(type, material(signPicture(ICONS[type])))
    this.hand = material(handPicture())
    for (let i = 0; i < MOST_SIGNS; i++) {
      const sign = new Sprite(this.pictures.get('loos'))
      sign.center.set(0.5, 0.05)
      sign.renderOrder = 20
      this.signs.push(sign)
      const back = new Mesh(this.quad, this.barBack)
      const front = new Mesh(this.quad, this.barFront)
      back.renderOrder = 21
      front.renderOrder = 22
      this.bars.push({ back, front })
      this.group.add(sign, back, front)
    }
    for (let i = 0; i < MOST_HANDS; i++) {
      const hand = new Sprite(this.hand)
      hand.center.set(0.5, 0)
      hand.renderOrder = 19
      this.hands.push(hand)
      this.group.add(hand)
    }
  }

  /** `size` is how many squares wide a sign has to be to look the same size however far away the camera is. */
  update(w: Weekend, now: number, size: number, moves: boolean, place: (person: number) => readonly [number, number, number]) {
    for (let i = 0; i < MOST_SIGNS; i++) {
      const job = w.jobs[i]
      const sign = this.signs[i]!
      const bar = this.bars[i]!
      sign.visible = job !== undefined
      bar.back.visible = bar.front.visible = job !== undefined && job.sent && job.done > 0
      if (!job)
        continue
      const high = job.stall ? 1.5 : 0.75
      const waiting = !job.sent
      const bob = moves && waiting ? Math.abs(Math.sin(now * 3.2 + i)) * 0.14 : 0
      sign.material = this.pictures.get(job.type)!
      sign.position.set(job.x, high + bob, job.y - (job.stall ? 0.5 : 0))
      sign.scale.setScalar(size * (waiting ? 1.12 : 0.78))
      if (bar.back.visible) {
        const wide = size * 1.05
        const y = high - size * 0.12
        bar.back.position.set(job.x - wide / 2 - 0.03, y, job.y - 0.1)
        bar.back.scale.set(wide + 0.06, size * 0.2, 1)
        bar.front.position.set(job.x - wide / 2, y, job.y - 0.09)
        bar.front.scale.set(Math.max(0.001, wide * Math.min(1, job.done / job.takes)), size * 0.13, 1)
      }
    }
    let used = 0
    for (const person of w.people) {
      if (person.stuck <= 0 || person.gone || used >= MOST_HANDS)
        continue
      const hand = this.hands[used++]!
      const [x, y, z] = place(person.id)
      const beat = moves ? Math.sin(now * 6 + person.id) : 0
      hand.visible = true
      hand.position.set(x, y + 0.86 + Math.abs(beat) * 0.08, z)
      hand.scale.set(size * (1 + beat * 0.05), size * (1 - beat * 0.05), 1)
    }
    for (; used < MOST_HANDS; used++)
      this.hands[used]!.visible = false
  }

  dispose() {
    for (const material of [...this.pictures.values(), this.hand]) {
      material.map?.dispose()
      material.dispose()
    }
    this.quad.dispose()
    this.barBack.dispose()
    this.barFront.dispose()
  }
}
