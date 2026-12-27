import type { Beach, Ending, Scoop } from '@ld/high-tide-core'
import type { View } from '@/lib/drawing/view'
import { ACROSS, SEA, WatchedTide } from '@ld/high-tide-core'
import { BeachPainter } from '@/lib/drawing/painter'
import { paletteFor } from '@/lib/drawing/palette'
import { fitBeach } from '@/lib/drawing/view'
import { clipWords } from '@/lib/words'

/** Six seconds, upright, which is what a chat shows without anybody pressing anything. */
export const CLIP = { seconds: 6, width: 720, height: 1280 }
/** It opens on the digging and ends on what was left, each long enough to take in. */
const OPENS_FOR = 0.6
const ENDS_FOR = 0.9
/** The size it is laid out at, before being drawn bigger. */
const PAGE = { width: 390, height: 390 * CLIP.height / CLIP.width }
const TITLE = 84
const CAPTION = 68

/** Which step of the tide is showing at a moment of the clip, when the tide takes so many steps from end to end. */
export function stepAt(seconds: number, steps: number): number {
  const part = (seconds - OPENS_FOR) / (CLIP.seconds - OPENS_FOR - ENDS_FOR)
  return Math.round(Math.min(1, Math.max(0, part)) * steps)
}

/** How often to look for the highest water, in steps. */
const LOOK_EVERY = 10

export interface ClipFrames {
  ending: Ending
  /** Before, the highest the water got, and after: what is sent when a phone cannot record. In steps of the tide. */
  moments: readonly [number, number, number]
  /** Draws the clip as it is at a step of the tide. Going backwards starts the tide again. */
  draw: (pen: CanvasRenderingContext2D, step: number) => void
  drawAt: (pen: CanvasRenderingContext2D, seconds: number) => void
}

/** Every picture in a clip, drawn from nothing but a beach, the scoops on it and which go it was. */
export function createClipFrames(beach: Beach, scoops: readonly Scoop[], goes = 0): ClipFrames {
  const whole = new WatchedTide(beach, scoops)
  let [highest, highestAt] = [0, 0]
  while (!whole.tide.isOver) {
    whole.step()
    const { step, water } = whole.tide
    const onTheSand = step % LOOK_EVERY === 0 ? water.subarray(SEA * ACROSS).reduce((sum, depth) => sum + depth, 0) : 0
    if (onTheSand > highest)
      [highest, highestAt] = [onTheSand, step]
  }
  const { ending } = whole
  const { step: steps } = whole.tide
  const view: View = fitBeach({ ...PAGE, title: TITLE, panel: CAPTION })
  const painter = new BeachPainter(beach, view, goes)
  const colours = paletteFor(beach.isNight)
  const ratio = CLIP.width / PAGE.width
  let showing = new WatchedTide(beach, scoops)

  function drawWords(pen: CanvasRenderingContext2D) {
    pen.setTransform(ratio, 0, 0, ratio, 0, 0)
    pen.textBaseline = 'middle'
    pen.fillStyle = colours.foam
    pen.font = '30px "Titan One", sans-serif'
    pen.fillText('High Tide', 20, 38)
    pen.font = '700 17px "Quicksand Variable", sans-serif'
    pen.fillText(beach.name, 20, 66)
    pen.fillStyle = colours.panel
    pen.fillRect(0, PAGE.height - CAPTION, PAGE.width, CAPTION)
    pen.fillStyle = colours.foam
    pen.font = '700 21px "Quicksand Variable", sans-serif'
    pen.fillText(clipWords(ending), 20, PAGE.height - CAPTION / 2, PAGE.width - 40)
  }

  function draw(pen: CanvasRenderingContext2D, step: number) {
    if (showing.tide.step > step)
      showing = new WatchedTide(beach, scoops)
    while (showing.tide.step < step && !showing.tide.isOver)
      showing.step()
    painter.paint(pen, showing.tide, ratio)
    drawWords(pen)
  }
  return { ending, moments: [0, highestAt, steps], draw, drawAt: (pen, seconds) => draw(pen, stepAt(seconds, steps)) }
}
