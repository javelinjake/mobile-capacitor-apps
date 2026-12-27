import type { BeachPlan } from '@ld/high-tide-core'
import type { Rng } from '@ld/utils/random/rng'
import { LONG, SHORE, WIDE } from '@ld/high-tide-core'
import { createRng } from '@ld/utils/random/rng'
import { paletteFor } from '../palette'

/*
 * What the last tide left: pebbles, broken shells, a line of weed and where a gull has walked. Each beach has its own, the
 * same every time. All of it is small, so nobody takes a pebble for a rock that would hold back the sea. The two sides
 * meet, because a screen wider than the beach is filled with more of the same.
 */
const DENSITY = 2
type Pen = CanvasRenderingContext2D

const PEBBLES = ['pebble-1', 'pebble-2', 'pebble-3', 'pebble-4', 'pebble-5', 'pebble-6'] as const
const SHELLS = ['shell-1', 'shell-2', 'shell-3', 'shell-4', 'shell-5'] as const
const WEED = ['weed-1', 'weed-2', 'weed-3', 'weed-4'] as const

/** By daylight, whatever the beach: the picture puts the moonlight on. */
const colours = () => paletteFor()

/** Dark first and a little to the right, so it sits on the sand. */
function withShadow(pen: Pen, draw: () => void) {
  pen.save()
  pen.shadowColor = colours()['litter-shade']
  pen.shadowBlur = 1.6
  pen.shadowOffsetX = 1.7
  pen.shadowOffsetY = 1.1
  draw()
  pen.restore()
}

function pebble(pen: Pen, rng: Rng, x: number, y: number) {
  const r = 0.5 + rng.next() ** 3 * 1.7
  pen.fillStyle = colours()[rng.pick(PEBBLES)]
  withShadow(pen, () => {
    pen.beginPath()
    pen.ellipse(x, y, r * (1 + rng.next() * 0.5), r, rng.next() * Math.PI, 0, Math.PI * 2)
    pen.fill()
  })
  pen.fillStyle = colours()['pebble-light']
  pen.beginPath()
  pen.ellipse(x - r * 0.3, y - r * 0.35, r * 0.45, r * 0.25, -0.5, 0, Math.PI * 2)
  pen.fill()
}

/** A fan with ribs, open one way or the other. */
function cockle(pen: Pen, rng: Rng, x: number, y: number) {
  const r = 1.8 + rng.next() * 1.5
  pen.save()
  pen.translate(x, y)
  pen.rotate(rng.next() * Math.PI * 2)
  const colour = colours()[rng.pick(SHELLS)]
  withShadow(pen, () => {
    pen.fillStyle = colour
    pen.beginPath()
    pen.moveTo(0, r * 0.75)
    pen.bezierCurveTo(-r * 1.35, r * 0.1, -r * 0.95, -r, 0, -r)
    pen.bezierCurveTo(r * 0.95, -r, r * 1.35, r * 0.1, 0, r * 0.75)
    pen.fill()
  })
  pen.strokeStyle = colours()['shell-rib']
  pen.lineWidth = 0.3
  pen.beginPath()
  for (let rib = -2; rib <= 2; rib++) {
    pen.moveTo(0, r * 0.7)
    pen.lineTo(rib * r * 0.38, -r * (0.92 - Math.abs(rib) * 0.12))
  }
  pen.stroke()
  pen.restore()
}

function starfish(pen: Pen, rng: Rng, x: number, y: number) {
  const r = 4.6 + rng.next() * 1.4
  pen.save()
  pen.translate(x, y)
  pen.rotate(rng.next() * Math.PI * 2)
  withShadow(pen, () => {
    pen.fillStyle = colours().starfish
    pen.strokeStyle = colours().starfish
    pen.lineJoin = 'round'
    pen.lineWidth = 1.3
    pen.beginPath()
    for (let point = 0; point < 10; point++) {
      const angle = point / 10 * Math.PI * 2
      const out = point % 2 ? r * 0.36 : r
      pen.lineTo(Math.cos(angle) * out, Math.sin(angle) * out)
    }
    pen.closePath()
    pen.fill()
    pen.stroke()
  })
  pen.fillStyle = colours()['starfish-dots']
  for (let arm = 0; arm < 5; arm++) {
    for (let dot = 1; dot < 5; dot++) {
      const angle = arm / 5 * Math.PI * 2
      pen.beginPath()
      pen.arc(Math.cos(angle) * r * dot * 0.2, Math.sin(angle) * r * dot * 0.2, 0.36, 0, Math.PI * 2)
      pen.fill()
    }
  }
  pen.restore()
}

function weed(pen: Pen, rng: Rng, x: number, y: number) {
  pen.save()
  pen.translate(x, y)
  pen.rotate(rng.next() * Math.PI)
  pen.lineCap = 'round'
  withShadow(pen, () => {
    for (let strand = rng.int(3, 6); strand > 0; strand--) {
      pen.strokeStyle = colours()[rng.pick(WEED)]
      pen.lineWidth = 0.5 + rng.next() * 0.8
      const bend = () => (rng.next() - 0.5) * 9
      pen.beginPath()
      pen.moveTo(bend() * 0.4, bend() * 0.4)
      pen.bezierCurveTo(bend(), bend(), bend(), bend(), bend() * 1.3, bend())
      pen.stroke()
    }
  })
  pen.restore()
}

/** Three toes and a heel, left and right, wandering off across the sand. */
function gull(pen: Pen, rng: Rng) {
  let [x, y] = [rng.next() * WIDE, SHORE + 40 + rng.next() * (LONG - SHORE - 80)]
  let heading = rng.next() * Math.PI * 2
  pen.lineCap = 'round'
  for (let step = 0; step < rng.int(14, 24); step++) {
    heading += (rng.next() - 0.5) * 0.35
    x += Math.cos(heading) * 7.5
    y += Math.sin(heading) * 7.5
    pen.save()
    pen.translate(x, y)
    pen.rotate(heading)
    pen.translate(0, step % 2 ? 1.9 : -1.9)
    for (const [colour, offset] of [['print-light', 0.45], ['print', 0]] as const) {
      pen.strokeStyle = colours()[colour]
      pen.lineWidth = 0.55
      pen.beginPath()
      for (const toe of [-0.6, 0, 0.6]) {
        pen.moveTo(-0.9 + offset, offset)
        pen.lineTo(-0.9 + offset + Math.cos(toe) * 2.7, offset + Math.sin(toe) * 2.7)
      }
      pen.stroke()
    }
    pen.restore()
  }
}

/** All of it on a canvas the size of the sand. */
export function drawLitter(beach: BeachPlan): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = WIDE * DENSITY
  canvas.height = (LONG - SHORE) * DENSITY
  const pen = canvas.getContext('2d')
  if (!pen)
    return canvas
  const rng = createRng(`litter ${beach.id}`)
  pen.scale(DENSITY, DENSITY)
  pen.translate(0, -SHORE)
  /** Not under the castle, or a rock. */
  const taken = [beach.castle, beach.otherCastle, ...(beach.rocks ?? []), ...(beach.springs ?? [])].flatMap(round => round ?? [])
  const isFree = (x: number, y: number) => taken.every(round => Math.hypot(round.x - x, round.y - y) > round.r + 7)
  /** Somewhere on the sand, and more often near the line the last tide got to. */
  const line = SHORE + 52 + rng.next() * 40
  const round = Math.PI * 2 / WIDE
  const lineAt = (x: number) => line + Math.sin(x * round + rng.next() * 0.2) * 9 + Math.sin(x * round * 3 + 1) * 4
  const put = (count: number, onLine: number, draw: (x: number, y: number) => void) => {
    for (let index = 0; index < count; index++) {
      const x = rng.next() * WIDE
      const y = rng.next() < onLine ? lineAt(x) + (rng.next() - 0.5) * 11 : SHORE + 12 + rng.next() * (LONG - SHORE - 18)
      // Nothing lies across the edge, where half of it would be missing.
      if (isFree(x, y) && x > 8 && x < WIDE - 8)
        draw(x, y)
    }
  }
  if (rng.next() < 0.7)
    gull(pen, rng)
  put(rng.int(70, 130), 0.55, (x, y) => pebble(pen, rng, x, y))
  put(rng.int(7, 15), 0.7, (x, y) => weed(pen, rng, x, y))
  put(rng.int(7, 14), 0.45, (x, y) => cockle(pen, rng, x, y))
  put(rng.weighted([5, 4, 1]), 0.3, (x, y) => starfish(pen, rng, x, y))
  return canvas
}
