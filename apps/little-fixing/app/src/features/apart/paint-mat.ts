import type { Pose } from './flights'
import type { Moving } from './motion'
import type { MatPlan } from './plan'
import type { Bits } from '@/world/art/apart'
import type { Brush } from '@/world/art/paint'
import { apart } from '@ld/little-fixing-core'
import { paintFailed } from '@/world/art/apart/failed'
import { FALLS } from '@/world/art/icons/breaks'
import { shadowOf } from '@/world/art/mat/carve'
import { box, picture, YELLOW } from '@/world/art/paint'
import { poseOf } from './flights'
import { filledIn, maskOf } from './mask'
import { CREAKS, WINKS } from './motion'

/** The thing on the mat, and everything that has come off it, laid out beside it. */

type Thing = apart.Thing

/** All of it in one colour, to go round the edge of something that is lit. A dot by itself is where there is nothing, and is left dark. */
function lit(source: HTMLCanvasElement): HTMLCanvasElement {
  const isIn = maskOf(source)
  return picture(source.width, source.height, (brush) => {
    brush.drawImage(source, 0, 0)
    brush.globalCompositeOperation = 'source-in'
    box(brush, YELLOW, 0, 0, source.width, source.height)
    if (!isIn)
      return
    for (let y = 0; y < source.height; y++) {
      for (let x = 0; x < source.width; x++) {
        if (isIn(x, y) && !isIn(x - 1, y) && !isIn(x + 1, y))
          brush.clearRect(x, y, 1, 1)
      }
    }
  })
}

interface Looks { picture: HTMLCanvasElement, shadow: HTMLCanvasElement, light: HTMLCanvasElement }
const looksOf = (source: HTMLCanvasElement): Looks => ({ picture: source, shadow: shadowOf(source), light: lit(source) })

const SHADOW = 0.3
const WAITING = 0.2
const LIT_BY = [[-2, 0], [2, 0], [0, -2], [0, 2]] as const
const STANDING: Pose = { along: 0, lift: 0, aside: 0, turn: 0, wide: 1, high: 1, alpha: 1 }

export function createMatPainter(thing: Thing, bits: Bits, { width, height, thing: corner, large, slots }: MatPlan) {
  const base = bits.base(100, 80)
  const shell = looksOf(base)
  const failed = looksOf(paintFailed(thing, bits))
  const [failedX, failedY, failedWide, failedHigh] = thing.failed.at
  const on = new Map(thing.pieces.map(({ id, at: [, , wide, high] }) => [id, looksOf(bits.pieces[id]!(wide, high))]))
  const down = new Map(thing.pieces.map(({ id }) => [id, bits.laid?.[id] ? looksOf(bits.laid[id].draw(bits.laid[id].width, bits.laid[id].height)) : on.get(id)!]))
  const masks = new Map(thing.pieces.map(({ id }) => {
    const { picture: source } = on.get(id)!
    const mask = maskOf(source)
    return [id, mask && filledIn(mask, source.width, source.height)]
  }))
  const failedMask = maskOf(failed.picture)

  /** The middle of a piece while it is on, in pixels of the mat. */
  function middleOf(id: string, pulls: apart.Pulls) {
    const piece = thing.pieces.find(one => one.id === id)!
    const [x, y, wide, high] = apart.whereItIs(piece, pulls)
    return { x: corner.x + (x + wide / 2) * large, y: corner.y + (y + high / 2) * large }
  }

  function put(brush: Brush, source: HTMLCanvasElement, x: number, y: number, size: number, { turn, wide, high, alpha }: Pose) {
    const before = brush.globalAlpha
    brush.globalAlpha = before * alpha
    const [across, tall] = [source.width * size, source.height * size]
    if (turn === 0 && wide === 1 && high === 1) {
      // Dead on the pixels of the picture whenever it is the right way up, so it is never soft.
      brush.drawImage(source, Math.round(x - across / 2), Math.round(y - tall / 2), Math.round(across), Math.round(tall))
    }
    else {
      brush.save()
      brush.translate(Math.round(x), Math.round(y))
      brush.rotate(turn * Math.PI * 2)
      brush.scale(size * wide, size * high)
      brush.drawImage(source, -source.width / 2, -source.height / 2)
      brush.restore()
    }
    brush.globalAlpha = before
  }

  function putWithShadow(brush: Brush, { picture: source, shadow }: Looks, x: number, y: number, size: number, pose: Pose = STANDING) {
    brush.globalAlpha = SHADOW
    put(brush, shadow, x + size + pose.lift * 0.2, y + size * 1.5, size, pose)
    brush.globalAlpha = 1
    put(brush, source, x, y - pose.lift, size, pose)
  }

  /** Lit round its edge, for a moment. It blinks twice, unless nothing is to blink. */
  function putLight(brush: Brush, { light }: Looks, x: number, y: number, isLit: boolean) {
    if (!isLit)
      return
    for (const [across, tall] of LIT_BY)
      put(brush, light, x + across, y + tall, large, STANDING)
  }

  function putFailed(brush: Brush, isFound: boolean) {
    const [x, y] = [corner.x + (failedX + failedWide / 2) * large, corner.y + (failedY + failedHigh / 2) * large]
    putLight(brush, failed, x, y, isFound)
    put(brush, failed.picture, x, y, large, STANDING)
  }

  function paint(brush: Brush, pulls: apart.Pulls, { now, flights, creaking, winking, dragged }: Moving, { isCalm, isFound }: { isCalm: boolean, isFound: boolean }) {
    brush.clearRect(0, 0, width, height)
    const isGoing = (id: string) => flights.some(flight => flight.id === id && flight.isOff)
    const left = apart.stillOn(thing, pulls)
    // A place for everything, and what is down in its place.
    for (const [id, slot] of Object.entries(slots)) {
      const [x, y] = [slot.x + slot.width / 2, slot.y + slot.height / 2]
      if (left.some(piece => piece.id === id) || isGoing(id)) {
        brush.globalAlpha = WAITING
        put(brush, down.get(id)!.shadow, x, y, 1, STANDING)
        brush.globalAlpha = 1
      }
      else {
        putWithShadow(brush, down.get(id)!, x, y, 1)
      }
    }
    putWithShadow(brush, shell, corner.x + base.width / 2 * large, corner.y + base.height / 2 * large, large)
    putFailed(brush, isFound)

    const isBlinking = winking !== null && !isCalm && Math.floor((now - winking.since) / WINKS * 5) % 2 === 1
    for (const { id } of left.toReversed()) {
      let { x, y } = middleOf(id, pulls)
      let pose = STANDING
      const moving = flights.find(flight => flight.id === id)
      if (moving) {
        // Only moved along so far, so it goes from where it was before this go.
        const from = middleOf(id, pulls.slice(0, pulls.lastIndexOf(id)))
        pose = poseOf(moving, now) ?? STANDING
        x = from.x + (x - from.x) * (pose.along || 0) + moving.from.x * (1 - pose.along)
        y = from.y + (y - from.y) * (pose.along || 0) + moving.from.y * (1 - pose.along)
      }
      else if (dragged?.id === id) {
        x += dragged.x
        y += dragged.y
        pose = { ...STANDING, lift: 6 }
      }
      else if (creaking?.ids.includes(id)) {
        x += Math.round(Math.sin((now - creaking.since) / CREAKS * Math.PI * 4) * 2)
      }
      putLight(brush, on.get(id)!, x, y - pose.lift, winking !== null && winking.ids.includes(id) && !isBlinking)
      putWithShadow(brush, on.get(id)!, x, y, large, pose)
    }

    for (const flight of flights) {
      const pose = flight.isOff ? poseOf(flight, now) : null
      if (!pose)
        continue
      const index = pulls.lastIndexOf(flight.id)
      const from = middleOf(flight.id, index < 0 ? [] : pulls.slice(0, index))
      const slot = slots[flight.id]
      // Whatever has no place on the mat goes out of the window, which is at the top.
      const to = slot ? { x: slot.x + slot.width / 2, y: slot.y + slot.height / 2 } : { x: width * 0.8, y: -40 }
      const [startX, startY] = [from.x + flight.from.x, from.y + flight.from.y]
      const looks = pose.along > 0.5 ? down.get(flight.id)! : on.get(flight.id)!
      const size = slot ? large + (1 - large) * pose.along : large
      putWithShadow(brush, looks, startX + (to.x - startX) * pose.along + pose.aside, startY + (to.y - startY) * pose.along, size, pose)
    }
  }

  /**
   * What is under a finger there, from the top down, or as near as makes no difference. Null when it is only the mat. A
   * finger that lands on something held, right beside what is holding it, meant that: a small screw on a big cover.
   */
  function touched(pulls: apart.Pulls, x: number, y: number, slop: number): string | null {
    const [across, tall] = [(x - corner.x) / large, (y - corner.y) / large]
    const on = apart.stillOn(thing, pulls).map(piece => ({ id: piece.id, at: apart.whereItIs(piece, pulls), mask: masks.get(piece.id) ?? null }))
    const sights = apart.inSight(thing, pulls).map(({ id }) => id)
    const seen = on.filter(({ id }) => sights.includes(id))
    // Anything there is to see of it will do, though it is only a toe sticking out.
    const under = [...on, { id: apart.FAILED, at: thing.failed.at, mask: failedMask && ((left: number, top: number) => failedMask(left + FALLS, top + FALLS)) }]
    const isIn = ([left, top, wide, high]: apart.Box) => across >= left && tall >= top && across < left + wide && tall < top + high
    const hit = under.find(({ at, mask }) => mask ? mask(across - at[0], tall - at[1]) : isIn(at))
    const farFrom = ([left, top, wide, high]: apart.Box) => Math.hypot(Math.max(left - across, 0, across - left - wide), Math.max(top - tall, 0, tall - top - high)) * large
    const nearestOf = (all: typeof seen, within: number) => all.map(({ id, at }) => ({ id, far: farFrom(at) })).filter(({ far }) => far <= within).toSorted((a, b) => a.far - b.far)[0]?.id ?? null
    if (!hit)
      return nearestOf(seen, slop)
    const holding = apart.heldBy(thing, pulls, hit.id).filter(({ id }) => apart.isFree(thing, pulls, id))
    return nearestOf(seen.filter(({ id }) => holding.some(piece => piece.id === id)), slop / 2) ?? hit.id
  }

  return { paint, touched }
}

export type MatPainter = ReturnType<typeof createMatPainter>
