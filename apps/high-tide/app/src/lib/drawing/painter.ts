import type { BeachPlan, Tide } from '@ld/high-tide-core'
import type { Overlay } from './overlay'
import type { Stage } from './real/stage'
import type { View } from './view'
import type { CastleLook } from '@/lib/castle/look'
import { castleLook } from '@/lib/castle/look'
import { FlatPainter } from './flat/flat-painter'

export interface PaintOptions {
  overlay?: Overlay
  hasOutline?: boolean
  /** For ripples and the flag. The tide's own time unless it is standing still and the sea should not be. */
  seconds?: number
}

export interface Painter {
  /** `ratio` is how many pixels the canvas has for each one on the page. */
  paint: (pen: CanvasRenderingContext2D, tide: Tide, ratio: number, options?: PaintOptions) => void
}

type Real = typeof import('./real')

let real: Real | undefined
let stage: Stage | undefined
/** A phone may take its graphics chip back. It is asked for again, but not for ever. */
let goes = 3
/** While it is being asked for. */
let opening: Promise<void> | undefined
/** Which picture this phone can draw is not known for the first moment. */
let isKnown = false
const watchers = new Set<() => void>()
const tellAll = () => watchers.forEach(watcher => watcher())

async function open(isSlowAllowed = false) {
  try {
    real ??= await import('./real')
    real.forgetPictures()
    stage = undefined
    stage = goes-- > 0 ? await real.openStage(isSlowAllowed) : undefined
  }
  catch {
    // Not fetched, so there is only the flat one.
  }
}

function openAgain(isSlowAllowed = false): Promise<void> {
  const mine = open(isSlowAllowed).finally(() => {
    if (opening === mine)
      opening = undefined
    isKnown = true
    tellAll()
  })
  opening = mine
  return mine
}

/** Gives up on the lifelike picture, until the game is next opened. */
function goFlat() {
  goes = 0
  stage = undefined
  tellAll()
}

let first: Promise<void> | undefined
/**
 * Fetches the lifelike picture, which is not in the first download, and finds out whether this phone can draw it. Always
 * settles: without it there is the flat one. Call it early, and again as often as you like.
 */
export function preparePicture(): Promise<void> {
  first ??= openAgain()
  return opening ?? first
}

/** Which picture there is: nothing until that is known. The sea ripples in the real one even when nothing is happening. */
export const pictureKind = () => !isKnown ? undefined : stage ? 'real' : 'flat'

/** Tells somebody whenever that changes, so what is on show is drawn again. */
export function watchPicture(watcher: () => void) {
  watchers.add(watcher)
  return () => void watchers.delete(watcher)
}

/**
 * For tests and screenshots on a computer with no graphics chip, which draws it slowly instead of not at all. Says which
 * picture there is after it: anything wrong with the lifelike one, and it is still the flat one.
 */
export async function drawRealSlowly() {
  await preparePicture()
  goes = 3
  await openAgain(true)
  return pictureKind()
}

/** Asks less of a phone that is falling behind: fewer pixels, and then the flat picture. False when there is no less. */
export function drawLess(): boolean {
  if (!stage)
    return false
  if (!real?.lowerDetail())
    goFlat()
  return true
}

/** Paints one beach, over and over as its tide comes in, with the castle that goes with this go at it. */
export class BeachPainter implements Painter {
  readonly #looks: readonly CastleLook[]
  #painter: { painter: Painter, on: Stage | undefined } | undefined

  constructor(private readonly beach: BeachPlan, private readonly view: View, castleGoes = 0) {
    this.#looks = [0, 1].map(which => castleLook(beach.id, castleGoes, which))
  }

  get #best(): Painter {
    if (!this.#painter || this.#painter.on !== stage)
      this.#painter = { painter: stage && real ? new real.RealPainter(stage, this.beach, this.view, this.#looks) : new FlatPainter(this.beach, this.view, this.#looks), on: stage }
    return this.#painter.painter
  }

  paint(...how: Parameters<Painter['paint']>) {
    if (stage && !stage.isAlive() && !opening)
      void openAgain()
    // The last picture stays up for the moment that takes.
    if (opening)
      return
    try {
      this.#best.paint(...how)
    }
    catch (error) {
      if (!stage)
        throw error
      // The lifelike one has gone wrong on this phone, which is no reason for there to be no beach.
      goFlat()
      this.#best.paint(...how)
    }
  }
}
