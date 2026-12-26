import type { Screen } from '@ld/little-fixing-core'
import type { Box } from '@/lib/layout'
import type { Size } from '@/lib/prefs'
import { drawnAt, layoutFor, PAD, PAIR, quietCorners } from '@/lib/layout'
import { scaleOf, SIZES } from '@/lib/prefs'

export const NONE = { top: 0, bottom: 0, left: 0, right: 0 }

/** The four sizes in the plan, on their sides, with what a real one has cut out of it. */
export const screens: [string, Screen][] = [
  ['a small phone', { width: 667, height: 375, density: 2, safe: NONE }],
  ['an iPhone', { width: 844, height: 390, density: 3, safe: { top: 0, bottom: 21, left: 47, right: 47 } }],
  ['a large phone with its camera on one side', { width: 932, height: 430, density: 3, safe: { ...NONE, left: 60 } }],
  ['a tablet', { width: 1180, height: 820, density: 2, safe: { ...NONE, top: 24, bottom: 20 } }],
]
/** The smallest there is. */
export const smallest: [string, Screen] = ['the smallest phone', { width: 568, height: 320, density: 2, safe: NONE }]
/** The top half of an Android phone, where both sets of buttons nearly touch. */
export const half: [string, Screen] = ['half of a split screen', { width: 360, height: 386, density: 3, safe: { ...NONE, top: 28 } }]

/** Every size, with A and B on either side. */
export const choices = SIZES.flatMap(size => [false, true].map(isSwapped => ({ size, isSwapped })))

export interface Placed { buttons: Box, corner: Box, isOnTheLeft: boolean }

/** Both sets of buttons and the corners they lie in, in points on the screen, placed as the page places them. */
export function placedOn(screen: Screen, size: Size, isSwapped: boolean): { walk: Placed, press: Placed } {
  const { width, height } = screen
  const layout = layoutFor(screen)
  const { edge } = layout
  const drawn = drawnAt(layout, scaleOf(size, 'sideways'))
  const quiet = quietCorners(layout, scaleOf(size, 'sideways'), isSwapped)
  const place = (across: number, box: Box, isOnTheLeft: boolean): Placed => {
    const left = isOnTheLeft ? edge.left : width - edge.right - across * drawn
    const top = height - edge.bottom - PAD * drawn
    const buttons = { left, top, width: across * drawn, height: PAD * drawn }
    return { isOnTheLeft, buttons, corner: { left: left + box.left * drawn, top: top + box.top * drawn, width: box.width * drawn, height: box.height * drawn } }
  }
  return { walk: place(PAD, quiet.walk, !isSwapped), press: place(PAIR, quiet.press, isSwapped) }
}

export const isIn = ({ left, top, width, height }: Box, x: number, y: number) => x > left && x < left + width && y > top && y < top + height
export const rightOf = ({ left, width }: Box) => left + width
