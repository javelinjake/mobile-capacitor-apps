import type { Crossing, Field, Road } from '@ld/thatll-do-core'
import type { View } from './view'
import { synthNoise } from '@ld/game'
import { PAINT } from '@/config/theme.config'
import { BOARD } from './view'

type Pen = CanvasRenderingContext2D

const { width: WIDE, height: TALL } = BOARD

/** The same every time: from 0 to 1, for which stone goes where. */
function shuffler(seed: number) {
  const noise = synthNoise(seed)
  return () => (noise() + 1) / 2
}

function box(pen: Pen, x: number, y: number, width: number, height: number, round: number) {
  pen.beginPath()
  pen.roundRect(x, y, width, height, Math.min(round, width / 2, height / 2))
  pen.fill()
}

function disc(pen: Pen, x: number, y: number, r: number, fill: string) {
  pen.fillStyle = fill
  pen.beginPath()
  pen.arc(x, y, r, 0, Math.PI * 2)
  pen.fill()
}

/** Mown stripes, curving a little, over everything there is room for. */
function paintGrass(pen: Pen, left: number, right: number, bottom: number) {
  pen.fillStyle = PAINT.grass
  pen.fillRect(left, 0, right - left, bottom)
  pen.fillStyle = PAINT.stripe
  for (let y = 64; y < bottom + 60; y += 104)
    pen.fill(new Path2D(`M-20 ${y}Q195 ${y - 50} 410 ${y}V${y + 52}Q195 ${y + 2} -20 ${y + 52}Z`))
}

/** A dry stone wall, two courses high, with a shadow under it. `k` is how big its stones are. */
function paintWall(pen: Pen, from: number, to: number, y: number, k: number, random: () => number) {
  if (to - from < 2)
    return
  pen.fillStyle = PAINT.shadow
  pen.fillRect(from, y + 13 * k, to - from, 6 * k)
  for (let course = 0; course < 2; course++) {
    let x = from - course * 9 * k
    while (x < to - 2) {
      const width = (17 + random() * 3) * k
      const start = Math.max(x, from)
      pen.fillStyle = PAINT.stones[Math.floor(random() * PAINT.stones.length)]
      box(pen, start, y - 13 * k + course * 12.5 * k, Math.max(1, Math.min(x + width, to) - start), 12 * k, 4 * k)
      x += width + 2 * k
    }
  }
}

function paintPosts(pen: Pen, [from, to]: readonly [number, number], y: number, k: number) {
  pen.fillStyle = PAINT.post
  box(pen, from - 8 * k, y - 22 * k, 12 * k, 42 * k, 3 * k)
  box(pen, to - 4 * k, y - 22 * k, 12 * k, 42 * k, 3 * k)
}

/** The gate, swung open on its post. */
function paintOpenGate(pen: Pen, [from, to]: readonly [number, number], y: number, k: number) {
  const size = Math.min(1, (to - from) / 96)
  pen.save()
  pen.translate(from, y - 4 * k)
  pen.rotate(-1.19)
  pen.scale(size, size)
  pen.strokeStyle = PAINT.rail
  pen.lineWidth = 6
  pen.lineCap = 'round'
  pen.stroke(new Path2D('M0 0H86M0 12H86M0 24H86M4 26L82 -2'))
  pen.restore()
}

/** The gate home once it has been shut: across the gap, over the grass. */
export function paintShutGate(pen: Pen, field: Field) {
  const s = 1 / field.scale
  const [from, to] = [field.gate[0] * s, field.gate[1] * s]
  const y = field.wallY * s
  pen.strokeStyle = PAINT.rail
  pen.lineWidth = Math.max(3, 5 * (0.55 + 0.45 * s))
  pen.lineCap = 'round'
  for (const rail of [-9, 0, 9]) {
    pen.beginPath()
    pen.moveTo(from + 6, y + rail)
    pen.lineTo(to - 6, y + rail)
    pen.stroke()
  }
  pen.beginPath()
  pen.moveTo(from + 8, y + 11)
  pen.lineTo(to - 8, y - 11)
  pen.stroke()
}

function paintStream(pen: Pen, { ways, half }: Crossing, y: number, s: number) {
  const deep = half * s
  pen.fillStyle = PAINT.shadow
  pen.fillRect(0, y - deep - 2, WIDE, deep * 2 + 4)
  pen.fillStyle = PAINT.water
  pen.fillRect(0, y - deep, WIDE, deep * 2)
  pen.strokeStyle = PAINT.ripple
  pen.lineWidth = 2
  pen.lineCap = 'round'
  for (let x = 14; x < WIDE; x += 46) {
    const drift = (x * 7) % 11 - 5
    pen.stroke(new Path2D(`M${x} ${y + drift * 0.6}q6 -4 12 0t12 0`))
  }
  for (const [from, to] of ways) {
    const [left, right] = [from * s, to * s]
    pen.fillStyle = PAINT.post
    box(pen, left - 5, y - deep - 6, 5, deep * 2 + 12, 2)
    box(pen, right, y - deep - 6, 5, deep * 2 + 12, 2)
    pen.fillStyle = PAINT.plank
    box(pen, left, y - deep - 5, right - left, deep * 2 + 10, 2)
    pen.strokeStyle = PAINT.rail
    pen.lineWidth = 1.5
    for (let plank = y - deep; plank < y + deep + 4; plank += 6) {
      pen.beginPath()
      pen.moveTo(left, plank)
      pen.lineTo(right, plank)
      pen.stroke()
    }
  }
}

function paintRoad(pen: Pen, road: Road, s: number, left: number, right: number) {
  const y = road.y * s
  const half = road.half * s
  pen.fillStyle = PAINT.verge
  pen.fillRect(left, y - half - 5, right - left, half * 2 + 10)
  pen.fillStyle = PAINT.road
  pen.fillRect(left, y - half, right - left, half * 2)
  pen.fillStyle = PAINT.roadLine
  for (let x = Math.floor(left / 40) * 40; x < right; x += 40)
    box(pen, x + 8, y - 1.5, 22, 3, 1.5)
}

function paintBush(pen: Pen, x: number, y: number, r: number) {
  disc(pen, x + 4, y + 8, r + 4, PAINT.shadow)
  disc(pen, x, y, r + 5, PAINT.bush)
  disc(pen, x - r * 0.3, y - r * 0.3, r * 0.62, PAINT.bushTop)
  disc(pen, x + r * 0.42, y + r * 0.1, r * 0.42, PAINT.bushTop)
}

/**
 * Hedges down both sides, where the screen is wider than the field, and the next field past them. They stop at the wall:
 * the count is written over the far field, and its words have to be read.
 */
function paintSides(pen: Pen, left: number, right: number, top: number, bottom: number, road: number | null) {
  if (right - WIDE < 3)
    return
  pen.fillStyle = PAINT.outside
  pen.fillRect(left, top, -left, bottom - top)
  pen.fillRect(WIDE, top, right - WIDE, bottom - top)
  const random = shuffler(9)
  for (const side of [-1, 1]) {
    for (let y = top + 18; y < bottom + 20; y += 17) {
      const r = 11 + random() * 4
      const x = side < 0 ? -r + 1 : WIDE + r - 1
      if (road !== null && Math.abs(y - road) < 34)
        continue
      disc(pen, x, y, r, PAINT.bush)
      disc(pen, x - r * 0.25, y - r * 0.3, r * 0.5, PAINT.bushTop)
    }
  }
}

/** Everything that does not move, drawn once to a hidden canvas and copied each frame. */
export function paintGround(pen: Pen, field: Field, view: View, pixels: number) {
  const { zoom } = view
  pen.setTransform(pixels * zoom, 0, 0, pixels * zoom, pixels * view.left, pixels * view.top)
  const [left, top] = [-view.left / zoom, -view.top / zoom]
  const [right, bottom] = [(view.width - view.left) / zoom, (view.height - view.top) / zoom]
  const s = 1 / field.scale
  const k = 0.55 + 0.45 * s
  const wallY = field.wallY * s
  const gate = [field.gate[0] * s, field.gate[1] * s] as const
  const random = shuffler(4)

  paintGrass(pen, left, right, Math.max(bottom, TALL))
  pen.fillStyle = PAINT.farField
  pen.fillRect(left, top, right - left, wallY - top)
  paintSides(pen, left, right, wallY, bottom, field.road ? field.road.y * s : null)
  if (field.road)
    paintRoad(pen, field.road, s, left, right)
  for (const crossing of field.crossings) {
    const y = crossing.y * s
    if (crossing.kind === 'stream') {
      paintStream(pen, crossing, y, s)
      continue
    }
    let from = 0
    for (const [start, end] of crossing.ways) {
      paintWall(pen, from, start * s - 5 * k, y, k * 0.8, random)
      paintPosts(pen, [start * s, end * s], y, k * 0.8)
      from = end * s + 5 * k
    }
    paintWall(pen, from, WIDE, y, k * 0.8, random)
  }
  paintWall(pen, Math.min(0, left), gate[0] - 5, wallY, k, random)
  paintWall(pen, gate[1] + 5, Math.max(WIDE, right), wallY, k, random)
  paintPosts(pen, gate, wallY, k)
  paintOpenGate(pen, gate, wallY, k)
  for (const bush of field.bushes)
    paintBush(pen, bush.x * s, bush.y * s, bush.r * s)
}
