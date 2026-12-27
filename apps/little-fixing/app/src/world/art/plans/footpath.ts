import type { Brush } from '../paint'
import { PLASTICS, tones } from '../kit/colours'
import { gravel, lanePath } from '../kit/ground'
import { writeMiddle } from '../kit/letters'
import { within } from '../kit/shapes'
import { box, outlined, picture, PLUM, scatter, shade, YELLOW } from '../paint'
import { pegsRound, stringTo } from './pegs'

/** The footpath over the hill: a post and a stile at Ida’s end, and the same stile in the hedge at the allotments. */
const [LIGHT, MAIN] = PLASTICS.PETG
const IRON = tones('navy')

/** The far end of a path, going back to grass a bit at a time: whether this bit of it is still path. */
const isPath = (x: number, y: number, left: number, fades: number) => left >= fades || scatter(x, y, 881) < left / fades

/** Trodden ground, as long as you like and 14 deep, wandering a little. `fades` is how much of the far end is going back to grass. */
export function paintTrodden(width: number, fades: number) {
  return picture(width, 22, (brush) => {
    for (let x = 0; x < width; x += 2) {
      const top = 3 + Math.round(2 * Math.sin(x / 17))
      for (let y = 0; y < 14; y += 2) {
        if (isPath(x, y, width - x, fades))
          within(brush, x, top + y, 2, 2, () => gravel(brush, x, top + y, 2, 2))
      }
      if (isPath(x, 14, width - x, fades * 2))
        box(brush, '#CDB380', x, top + 13 - Math.floor(scatter(x, 2, 882) * 2), 2, 1)
    }
  })
}

/** What there is to stop at: a flat stone with a cushion of moss, or a bell on a bracket. */
function stopAt(brush: Brush, what: string | undefined) {
  if (what === 'seat') {
    shade(brush, 0, 34, 16, 4)
    outlined(brush, '#C9CED8', 0, 28, 14, 8)
    box(brush, '#E6E9F0', 1, 29, 12, 2)
    box(brush, '#7FBB55', 2, 33, 5, 2)
  }
  else if (what === 'bell') {
    outlined(brush, IRON.main, 2, 18, 12, 3)
    outlined(brush, YELLOW, 2, 21, 7, 7)
    outlined(brush, YELLOW, 0, 26, 11, 4)
    box(brush, '#FFF3DC', 4, 22, 1, 4)
    box(brush, PLUM, 5, 30, 1, 3)
  }
}

/** Which way, on two arms, 34 by 36. `done/seat` and `done/bell` have something to stop at. */
export function paintPathPost(look: string) {
  const [stage, what] = look.split('/')
  return picture(46, 38, (brush) => {
    if (stage === 'pegs') {
      pegsRound(brush, 0, 18, 18, 7)
      stringTo(brush, 16, 28, 40, 24)
      // The bit of wool.
      box(brush, '#FFFFFF', 27, 24, 4, 3)
      return
    }
    shade(brush, 10, 34, 12, 4)
    outlined(brush, '#A2683A', 13, stage === 'half' ? 16 : 3, 5, stage === 'half' ? 21 : 34)
    box(brush, '#D69A5E', 14, stage === 'half' ? 17 : 4, 1, stage === 'half' ? 19 : 32)
    if (stage === 'done') {
      outlined(brush, MAIN, 9, 6, 32, 11)
      box(brush, LIGHT, 10, 7, 30, 1)
      box(brush, MAIN, 40, 9, 3, 5)
      writeMiddle(brush, 'Fitz', 9, 9, 31, '#FFFBEF')
      stopAt(brush, what)
    }
  })
}

/** A stile, 30 by 24: two posts, two rails and a step to stand on. Walk through from the left. */
export function paintStile() {
  return picture(28, 26, (brush) => {
    shade(brush, 0, 21, 26, 4)
    for (const post of [2, 20])
      outlined(brush, '#A2683A', post, 0, 4, 24)
    for (const rail of [4, 11]) {
      outlined(brush, MAIN, 0, rail, 26, 4)
      box(brush, LIGHT, 1, rail + 1, 24, 1)
    }
    outlined(brush, '#D69A5E', 5, 17, 16, 4)
  })
}

/** The long flat stones along the middle of the allotments, going on through the hedge and out the other side, 76 by 34. */
const LANE = { wide: 76, hedge: { from: 35, until: 52 }, fades: 22 }
export function paintLaneOn() {
  return picture(LANE.wide, 34, (brush) => {
    for (let x = 0; x < LANE.wide; x += 2) {
      const top = scatter(x, 5, 883) < 0.5 ? 1 : 2
      for (let y = top; y < 32; y += 2) {
        if (isPath(x, y, LANE.wide - x, LANE.fades))
          within(brush, x, y, 2, 2, () => lanePath(brush, x, y, 2, 2))
      }
    }
    // The hedge has been cut back, and still leans over a bit.
    box(brush, 'rgba(32, 18, 58, 0.24)', LANE.hedge.from, 1, LANE.hedge.until - LANE.hedge.from, 4)
  })
}
