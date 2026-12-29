import type { FieldEvent, KitType, Weekend } from '@ld/mudfest-core'
import type { RouteEnd } from './route'
import type { Insets, Shot } from './view'

export interface WorldOptions {
  /** Things that jump about sit still instead. */
  reducedMotion: boolean
  lessRain: boolean
  /** How finely it is drawn, once and for all: a phone never has to change it in the middle of a day. */
  sharpness?: 'full' | 'less'
}

/** How the field is being looked at this moment. Everything else shown, it reads out of the weekend. */
export interface Look {
  /** Seconds, steady. */
  now: number
  dt: number
  /** How far on from the last step of the rules the screen is, 0 to 1. */
  between: number
}

/**
 * A drawing of the field that can be played on: the 3D world, or the plain map for a phone that cannot draw one. It decides
 * nothing; it shows a weekend and says where on the field a finger is.
 */
export interface Picture {
  setWeekend: (w: Weekend) => void
  setSize: (width: number, height: number) => void
  setInsets: (insets: Insets) => void
  setShot: (shot: Shot, cut?: boolean) => void
  setOptions: (options: Partial<WorldOptions>) => void
  setSign: (words: string) => void
  setLine: (line: readonly (readonly [number, number])[] | null, end?: RouteEnd) => void
  showGhost: (type: KitType, gx: number, gy: number, fits: boolean) => void
  hideGhost: () => void
  pinch: (by: number, dx: number, dy: number, px: number, py: number) => void
  resetZoom: () => void
  fieldAt: (px: number, py: number) => [number, number]
  screenAt: (x: number, y: number, high?: number) => [number, number]
  /** How far up the field a sign's picture looks to be from the job it stands over, in squares. */
  readonly signsAbove: number
  /** Little pictures of what there is to buy, once `prepare` is done. Empty where there are none to be had. */
  readonly thumbs: Partial<Record<KitType, string>>
  stepped: () => void
  happened: (event: FieldEvent) => void
  confetti: () => void
  render: (look: Look) => void
  /** Gets everything ready to draw, before the first frame. */
  prepare: () => Promise<void>
  dispose: () => void
}
