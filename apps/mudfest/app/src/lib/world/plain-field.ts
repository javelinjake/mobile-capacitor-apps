import type { FieldEvent, KitType, Weekend } from '@ld/mudfest-core'
import type { Look, Picture, WorldOptions } from './picture'
import type { RouteEnd } from './route'
import type { Insets, Shot } from './view'
import { at, FIELDS, GH, GW, KIT, MH, MW, onStage, SUB } from '@ld/mudfest-core'
import { PALETTE } from './palette'

const css = (colour: number) => `#${colour.toString(16).padStart(6, '0')}`
const SHADES = [PALETTE.grass, PALETTE.worn, PALETTE.mudLight, PALETTE.mud, PALETTE.mudDark].map(css)
const STALLS: Record<KitType, [string, string]> = {
  bar: [css(PALETTE.yellow), 'Bar'],
  loos: [css(PALETTE.sky), 'Loos'],
  chips: [css(PALETTE.red), 'Chips'],
  slide: [css(PALETTE.pink), 'Slide'],
  boards: [css(PALETTE.wood), ''],
}

/** The field as a flat map on a 2D canvas, for a phone whose 3D has gone and will not come back. Everything still works on it. */
export class PlainField implements Picture {
  readonly signsAbove = 0
  readonly thumbs = {}
  private readonly pen: CanvasRenderingContext2D
  private weekend: Weekend | null = null
  private size = { width: 1, height: 1 }
  private insets: Insets = { top: 0, bottom: 0 }
  private line: readonly (readonly [number, number])[] | null = null
  private ghost: { type: KitType, gx: number, gy: number, fits: boolean } | null = null

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.pen = canvas.getContext('2d')!
  }

  setWeekend(w: Weekend) {
    this.weekend = w
  }

  setSize(width: number, height: number) {
    this.size = { width, height }
    const sharp = Math.min(2, globalThis.devicePixelRatio || 1)
    this.canvas.width = Math.round(width * sharp)
    this.canvas.height = Math.round(height * sharp)
  }

  setInsets(insets: Insets) {
    this.insets = insets
  }

  setShot(_shot: Shot) {}
  setOptions(_options: Partial<WorldOptions>) {}
  setSign(_words: string) {}
  pinch() {}
  resetZoom() {}
  stepped() {}
  happened(_event: FieldEvent) {}
  confetti() {}
  async prepare() {}
  dispose() {}

  setLine(line: readonly (readonly [number, number])[] | null, _end?: RouteEnd) {
    this.line = line
  }

  showGhost(type: KitType, gx: number, gy: number, fits: boolean) {
    this.ghost = { type, gx, gy, fits }
  }

  hideGhost() {
    this.ghost = null
  }

  /** A square's size in pixels, and where the field's corner is. */
  private get frame() {
    const { width, height } = this.size
    const open = height - this.insets.top - this.insets.bottom
    const square = Math.max(4, Math.min(width / GW, open / GH))
    return { square, left: (width - square * GW) / 2, top: this.insets.top + (open - square * GH) / 2 }
  }

  fieldAt(px: number, py: number): [number, number] {
    const { square, left, top } = this.frame
    return [(px - left) / square, (py - top) / square]
  }

  screenAt(x: number, y: number): [number, number] {
    const { square, left, top } = this.frame
    return [left + x * square, top + y * square]
  }

  render(_look: Look) {
    const { pen, weekend: w, size } = this
    if (!w)
      return
    const { square, left, top } = this.frame
    const sharp = this.canvas.width / size.width
    pen.setTransform(sharp, 0, 0, sharp, 0, 0)
    pen.fillStyle = css(PALETTE.hedge)
    pen.fillRect(0, 0, size.width, size.height)
    pen.setTransform(sharp * square, 0, 0, sharp * square, left * sharp, top * sharp)
    const box = (colour: string, x: number, y: number, wide: number, tall: number) => {
      pen.fillStyle = colour
      pen.fillRect(x, y, wide, tall)
    }
    const dot = (colour: string, x: number, y: number, r: number) => {
      pen.fillStyle = colour
      pen.beginPath()
      pen.arc(x, y, r, 0, Math.PI * 2)
      pen.fill()
    }
    for (let y = 0; y < MH; y++) {
      for (let x = 0; x < MW; x++)
        box(SHADES[Math.min(4, Math.floor(w.mud[y * MW + x]! * 5))]!, x / SUB, y / SUB, 1 / SUB + 0.02, 1 / SUB + 0.02)
    }
    const { river, bridges } = FIELDS[w.field]
    for (let x = 0; x < GW; x++) {
      if (river !== null)
        box(css((bridges as readonly number[]).includes(x) ? PALETTE.wood : PALETTE.water), x, river, 1, 1)
      for (let y = 0; y < GH; y++) {
        if (w.boards[at(x, y)])
          box(css(PALETTE.wood), x + 0.04, y + 0.04, 0.92, 0.92)
      }
    }
    const words = (text: string, x: number, y: number, tall: number) => {
      pen.font = `700 ${tall}px Rubik, sans-serif`
      pen.textAlign = 'center'
      pen.fillStyle = css(PALETTE.ink)
      pen.fillText(text, x, y)
    }
    box(css(PALETTE.pink), 3, 0, 9, 3)
    words(onStage(w).on ? onStage(w).band!.name : 'Mudfest', 7.5, 1.8, 0.8)
    for (const { type, gx, gy, shut } of w.stalls) {
      box(shut ? css(PALETTE.steel) : STALLS[type][0], gx, gy, KIT[type].w, KIT[type].h)
      words(STALLS[type][1], gx + 1, gy + 0.7, 0.55)
    }
    for (const person of w.people) {
      if (person.in && !person.gone)
        dot(css(person.muck > 0.5 ? PALETTE.mudLight : PALETTE.coats[person.id % PALETTE.coats.length]!), person.x, person.y, 0.16)
    }
    for (const { x, y } of w.crews)
      dot(css(PALETTE.orange), x, y, 0.24)
    box(css(PALETTE.red), w.tractor.x - 0.4, w.tractor.y - 0.4, 0.8, 0.8)
    for (const { x, y, sent } of w.jobs) {
      if (!sent) {
        dot(css(PALETTE.yellow), x, y, 0.6)
        words('!', x, y + 0.3, 0.9)
      }
    }
    for (const { x, y, stuck, gone } of w.people) {
      if (stuck > 0 && !gone)
        dot(css(PALETTE.pink), x, y - 0.4, 0.3)
    }
    if (this.line && this.line.length > 1) {
      pen.strokeStyle = css(PALETTE.yellow)
      pen.lineWidth = 0.3
      pen.beginPath()
      this.line.forEach(([x, y]) => pen.lineTo(x, y))
      pen.stroke()
    }
    if (this.ghost) {
      const { type, gx, gy, fits } = this.ghost
      pen.strokeStyle = css(fits ? PALETTE.yellow : PALETTE.pink)
      pen.lineWidth = 0.15
      pen.strokeRect(gx, gy, KIT[type].w, KIT[type].h)
    }
  }
}
