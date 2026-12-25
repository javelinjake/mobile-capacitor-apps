import { LAMP, SHORE, WINDOW } from '@/world/art/scenes/ending/places'

/** What the ending shows at each moment, worked out from the shot and the seconds since it began. Nothing here draws. */

export interface Point { x: number, y: number }
export interface Camera extends Point { zoom: number }
/** Where the light falls, and how strong it is, from 0 to 1. */
export interface Beam extends Point { strength: number }
export type Picture = 'lens' | 'shore' | 'gallery'

/** Without words: the lens in the dark, and the lamp coming up. Then one for each line of `theLight`. */
export const SHOT = { lens: 0, lighthouse: 1, village: 2, boats: 3, rail: 4 } as const
export const LENS_SECONDS = 3.4
/** The lens, and the lighthouse the camera pulls back from, start this much bigger than life. */
export const CLOSE = 2.5
/** From one picture to the next. */
export const FADE_SECONDS = 0.9

export interface View { width: number, height: number }
/** Art pixels at the bottom of the view that the words are over. */
export const wordsRoom = ({ width, height }: View) => Math.round(height * (height > width ? 0.24 : 0.3))

export function pictureFor(shot: number): Picture {
  if (shot === SHOT.lens)
    return 'lens'
  return shot >= SHOT.rail ? 'gallery' : 'shore'
}

/** How far the lamp has come up, from 0 to 4. It only ever gets brighter. */
export function lampStep(shot: number, seconds: number): number {
  return shot === SHOT.lens ? Math.max(0, Math.min(4, Math.floor((seconds - 0.5) / 0.55))) : 4
}

/** Slow to start and slow to stop. */
function ease(part: number) {
  const inside = Math.max(0, Math.min(1, part))
  return inside * inside * (3 - 2 * inside)
}

type Key = readonly [seconds: number, x: number, y: number]
function along(keys: readonly Key[], seconds: number, step: (part: number) => number = part => part): Point {
  const next = keys.findIndex(([at]) => at > seconds)
  if (next <= 0) {
    const [, x, y] = keys.at(next)!
    return { x, y }
  }
  const [[from, x, y], [to, toX, toY]] = [keys[next - 1]!, keys[next]!]
  const part = step((seconds - from) / (to - from))
  return { x: x + (toX - x) * part, y: y + (toY - y) * part }
}

/** The lamp is never nearer the top of the screen than this. */
const LEAST_ABOVE = 54
/** The whole tower and its rock, or the top of it on a phone on its side. */
const towerView = (view: View) => ({ x: LAMP.x, y: Math.min(222, LAMP.y - LEAST_ABOVE + (view.height - wordsRoom(view)) / 2) })
const HOME_VIEW = { x: WINDOW.x, y: WINDOW.y + 16 }
const HARBOUR_VIEW = { x: 632, y: 300 }

/** Where the camera is once each shot has settled. */
function restOf(shot: number, view: View): Point {
  if (shot <= SHOT.lighthouse)
    return towerView(view)
  return shot === SHOT.village ? HOME_VIEW : HARBOUR_VIEW
}

/** What the middle of the picture looks at. `from` is where the camera was as the shot began. */
export function cameraAt(shot: number, seconds: number, { from, view, isCalm }: { from: Camera, view: View, isCalm: boolean }): Camera {
  const rest = restOf(shot, view)
  if (isCalm || shot >= SHOT.rail)
    return { ...rest, zoom: 1 }
  const settled = from.zoom + (1 - from.zoom) * ease(seconds / 1.2)
  switch (shot) {
    case SHOT.lens: return { ...rest, zoom: CLOSE }
    case SHOT.lighthouse: return { ...rest, zoom: CLOSE + (1 - CLOSE) * ease((seconds - 0.6) / 4.4) }
    case SHOT.village: return { ...along([[0, from.x, from.y], [2.4, 604, 285], [4.4, 478, 300], [6.4, 372, 262], [9, rest.x, rest.y], [60, rest.x, rest.y]], seconds, ease), zoom: settled }
    default: return { ...along([[0, from.x, from.y], [3.6, rest.x, rest.y], [60, rest.x, rest.y]], seconds, ease), zoom: settled }
  }
}

/**
 * Once round, in seconds: from the lighthouse over the harbour, the pier and the allotments to your window, away over
 * the land, back along the horizon behind it all, out to sea, and round in front. Far slower than a real one, and never a flash.
 */
const ROUND: readonly Key[] = [
  [0, 740, 400],
  [2.4, 604, 330],
  [4.4, 478, 335],
  [6.4, 372, 290],
  [9, 84, 316],
  [11, 40, 312],
  [13, -280, 300],
  [14, -300, 236],
  [16.5, 690, 226],
  [18, 1240, 232],
  [19, 1300, 300],
  [21, 860, 430],
  [22, 740, 400],
]
export const ROUND_SECONDS = 22
/** The light starts where it can be seen coming round. */
const FIRST_LOOK = 17

/** The light's own clock as a shot begins. It carries on from one to the next, but the village's shot begins at the harbour. */
export function roundAt(shot: number, before: number): number {
  if (shot === SHOT.lighthouse)
    return FIRST_LOOK
  return shot === SHOT.village ? 0 : before
}

/** Where the beam falls at that time, `sinceShot` seconds into a shot. It comes up softly where the light has jumped. */
export function beamAt(shot: number, round: number, sinceShot: number): Beam | null {
  if (shot === SHOT.lens)
    return null
  const fall = along(ROUND, round % ROUND_SECONDS)
  const isBehind = fall.y < 250
  const rise = shot === SHOT.lighthouse || shot === SHOT.village ? ease(sinceShot / 1.4) : 1
  return { ...fall, strength: (isBehind ? 0.55 : 1) * rise }
}

/** With steady lights nothing goes round: the whole village comes up a little brighter, and stays. */
export function glowAt(shot: number, seconds: number, isCalm: boolean): number {
  if (!isCalm || shot === SHOT.lens)
    return 0
  return shot === SHOT.lighthouse ? 0.42 * ease(seconds / 2.5) : 0.42
}

/** The red boat, leaving the quay for the dark. Nowhere until its shot, and out by the point after it. */
export function boatAt(shot: number, seconds: number, isCalm: boolean): Point | null {
  if (shot !== SHOT.boats)
    return null
  if (isCalm)
    return { x: 668, y: 376 }
  const { x, y } = along([[0, 596, 356], [2, 596, 356], [7, 640, 368], [22, 800, 404], [60, 960, 440]], seconds)
  return { x: Math.round(x), y: Math.round(y) }
}

/** Boats along the horizon with their lamps on: one, then three, then a line of them. */
export const FAR_BOATS = [636, 586, 671, 612, 655, 573, 699, 624, 603, 818, 684, 838, 592, 646, 804] as const
export function boatsAnswering(shot: number, seconds: number, isCalm: boolean): number {
  if (shot < SHOT.boats)
    return 0
  if (isCalm || shot > SHOT.boats)
    return FAR_BOATS.length
  if (seconds < 5)
    return 0
  return seconds < 6.6 ? 1 : seconds < 8 ? 3 : Math.min(FAR_BOATS.length, 3 + Math.floor((seconds - 8) / 0.45))
}

/** Where a view that size puts its top left corner, never past the edge of the painting. In whole pixels. */
export function cornerOf({ x, y }: Point, view: View): Point {
  const high = view.height - wordsRoom(view)
  return {
    x: Math.round(Math.max(0, Math.min(SHORE.wide - view.width, x - view.width / 2))),
    y: Math.round(Math.max(0, Math.min(SHORE.tall - view.height, y - high / 2))),
  }
}
