import type { Vec3 } from './units'
import { z } from 'zod'

/**
 * The slow-motion film of a crash or a big jump: which camera, where, how slow, and in what order. Only a plan, worked
 * out from what happened, so the same crash is always filmed the same way and it can be tested without drawing it.
 */
const Vector = z.tuple([z.number(), z.number(), z.number()])

export const MomentSchema = z.object({
  kind: z.enum(['crash', 'jump']),
  /** When it happened: the hit, or touching down. Seconds. */
  at: z.number(),
  /** The first and last times there is a picture for. */
  from: z.number(),
  to: z.number(),
  /** Where it happened, and which way the car was going (level, one metre long). */
  point: Vector,
  heading: Vector,
  /** A jump: when and where it left the ground. */
  takeoff: z.object({ at: z.number(), point: Vector }).nullable(),
  /** How hard it hit, m/s. */
  strength: z.number(),
})
export type Moment = z.infer<typeof MomentSchema>

export interface Shot {
  /** The part of the run it shows, seconds, and how fast: 0.25 is a quarter of real speed. */
  from: number
  to: number
  rate: number
  eye: Vec3
  /** How far the camera slides over the shot, metres. */
  slide: Vec3
  fov: number
}

export interface FilmOptions {
  /** Half the length of the car. */
  radius: number
  /** How much of the way from one point to another is clear, 0 to 1. */
  clear: (from: Vec3, to: Vec3) => number
}

/** Slow motion only happens for something worth it. */
export const FILM = {
  /** A knock this hard (m/s) is worth watching again, whether or not anything broke. */
  hardKnock: 5,
  /** So is a jump this long (s). */
  airSeconds: 0.3,
  /** Kept before and after the moment, seconds. */
  before: 2.4,
  after: 1.3,
  /** While driving, a break is shown this slow for this long (s of real time). */
  liveRate: 0.3,
  liveSeconds: 0.55,
} as const

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const times = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s]
const UP: Vec3 = [0, 1, 0]

/** A spot around a point: ahead along the car's path, to its left, and up. */
function around(point: Vec3, heading: Vec3, ahead: number, left: number, up: number): Vec3 {
  const side: Vec3 = [heading[2], 0, -heading[0]]
  return add(add(add(point, times(heading, ahead)), times(side, left)), times(UP, up))
}

export function planShots(moment: Moment, { radius, clear }: FilmOptions): Shot[] {
  const { at, point, heading, takeoff } = moment
  const within = (time: number) => Math.min(moment.to, Math.max(moment.from, time))
  /** The spot with the clearer view of the two sides, brought closer if something is still in the way. */
  const place = (centre: Vec3, ahead: number, left: number, up: number): { eye: Vec3, side: number } => {
    const from = add(centre, times(UP, radius * 0.5 + 0.1))
    const [a, b] = [1, -1].map((side) => {
      const eye = around(centre, heading, ahead, left * side, up)
      return { eye, side, free: clear(from, eye) }
    }) as [{ eye: Vec3, side: number, free: number }, { eye: Vec3, side: number, free: number }]
    const best = b.free > a.free + 0.05 ? b : a
    const share = Math.max(0.35, best.free)
    return { eye: add(from, times([best.eye[0] - from[0], best.eye[1] - from[1], best.eye[2] - from[2]], share)), side: best.side }
  }
  const shot = (from: number, to: number, rate: number, eye: Vec3, slide: Vec3, fov: number): Shot => ({ from: within(from), to: within(to), rate, eye, slide, fov })

  if (moment.kind === 'jump' && takeoff) {
    const air = at - takeoff.at
    const middle = takeoff.at + air * 0.55
    const lip = place(takeoff.point, radius * 2 + 0.5, 1.4 + radius * 1.6, -0.1)
    const over = place([(takeoff.point[0] + point[0]) / 2, Math.max(takeoff.point[1], point[1]), (takeoff.point[2] + point[2]) / 2], 0, 2 + radius * 2.4, 0.4)
    const down = place(point, 1.6 + radius * 2, 1 + radius, 0.35)
    return [
      shot(takeoff.at - 0.35, middle, 0.45, lip.eye, times(heading, 0.4), 52),
      shot(takeoff.at, at, 0.35, over.eye, times(heading, 0.6), 50),
      shot(middle, at + 1, 0.3, down.eye, [0, 0.15, 0], 48),
    ].filter(({ from, to }) => to - from > 0.05)
  }
  const wide = place(point, -0.5 - radius, 1.7 + radius * 2, 0.35 + radius * 0.4)
  const close = place(point, -0.9 - radius * 1.2, 0.8 + radius, 0.3)
  const above = place(point, -0.8 - radius, 0.9, 2 + radius * 2)
  return [
    shot(at - 0.5, at + 0.2, 0.35, wide.eye, times(heading, 0.25), 48),
    shot(at - 0.1, at + 0.45, 0.13, close.eye, [0, 0.08, 0], 44),
    shot(at - 0.25, at + 1.1, 0.45, above.eye, times(heading, 0.5), 55),
  ].filter(({ from, to }) => to - from > 0.05)
}

/** How long the film is, in real seconds. */
export const filmLength = (shots: readonly Shot[]) => shots.reduce((sum, { from, to, rate }) => sum + (to - from) / rate, 0)

/** What is on screen this many real seconds in: which shot, which moment of the run, and where its camera is. Null at the end. */
export function filmAt(shots: readonly Shot[], seconds: number): { index: number, time: number, eye: Vec3, fov: number } | null {
  let left = seconds
  for (const [index, { from, to, rate, eye, slide, fov }] of shots.entries()) {
    const length = (to - from) / rate
    if (left < length)
      return { index, time: from + left * rate, eye: add(eye, times(slide, left / length)), fov }
    left -= length
  }
  return null
}

/** The same moment on a clock that starts `by` seconds later, kept to what a recording of `duration` seconds holds. */
export function momentOnClock(moment: Moment, by: number, duration: number): Moment {
  const within = (time: number) => Math.min(duration, Math.max(0, time - by))
  return { ...moment, at: within(moment.at), from: within(moment.from), to: within(moment.to), takeoff: moment.takeoff && { ...moment.takeoff, at: within(moment.takeoff.at) } }
}

/** Is it worth stopping for? Always in a test of jumping or crashing, and anywhere else when something came off the car. */
export const worthAFilm = (rule: string, moment: Moment, kept: number) => (kept < 1 && moment.kind === 'crash') || ['stunt', 'jump', 'endurance'].includes(rule)
