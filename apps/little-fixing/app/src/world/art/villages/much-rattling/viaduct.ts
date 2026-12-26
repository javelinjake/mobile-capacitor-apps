import type { Brush } from '../../paint'
import { write } from '../../kit/letters'
import { oval, stones, within } from '../../kit/shapes'
import { snowAlong } from '../../kit/snow'
import { box, CREAM, outlined, picture, PLUM, scatter, shade } from '../../paint'
import { FRONTS, LANE_PICTURE, PIERS, VIADUCT } from './layout'

/** Twenty-two arches. You can see six of them from the lane. */

export const BRICK = { face: '#A9707A', light: '#C08A8E', dark: '#8A5663', gap: '#93606C', under: '#5E3D55' }
const LEFT = -LANE_PICTURE.left
const END = LANE_PICTURE.width + LEFT
const { top: TOP, crown: CROWN, springs: SPRINGS } = VIADUCT

export const pierAt = (index: number) => PIERS.first + index * PIERS.apart

export function viaduct(brush: Brush) {
  // The shade of it, on the grass behind and on whatever is under it.
  shade(brush, LEFT, FRONTS - 40, END - LEFT, 40, 0.16)
  for (let pier = 0; pier < PIERS.count; pier++) {
    leg(brush, pierAt(pier))
    if (pier < PIERS.count - 1)
      arch(brush, pierAt(pier) + PIERS.wide, PIERS.apart - PIERS.wide)
  }
  deck(brush)
  // Whoever counts them has never got the same number twice.
  for (const [pier, words] of [[1, '7'], [2, '8'], [4, '10'], [5, '11'], [7, '11']] as const)
    write(brush, words, pierAt(pier) + 9, FRONTS - 62, CREAM)
}

/** One leg, 32 wide, with a stone cap and a stone foot. */
function leg(brush: Brush, x: number) {
  const { wide } = PIERS
  shade(brush, x - 5, FRONTS - 4, wide + 14, 7, 0.3)
  box(brush, PLUM, x, SPRINGS, wide, FRONTS - SPRINGS)
  bricks(brush, x + 1, SPRINGS, wide - 2, FRONTS - SPRINGS - 1)
  // Lit from the left.
  box(brush, 'rgba(255, 238, 214, 0.22)', x + 1, SPRINGS, 3, FRONTS - SPRINGS - 1)
  shade(brush, x + wide - 9, SPRINGS, 8, FRONTS - SPRINGS - 1, 0.22)
  outlined(brush, '#D9CFC0', x - 2, SPRINGS - 3, wide + 4, 7)
  box(brush, '#EFE7DB', x - 1, SPRINGS - 2, wide + 2, 2)
  outlined(brush, '#BDB3AF', x - 2, FRONTS - 9, wide + 4, 9)
  box(brush, '#DAD2CC', x - 1, FRONTS - 8, wide + 2, 2)
  // What blew in under it. Only the foot sticks out far enough.
  snowAlong(brush, x - 1, FRONTS - 8, wide + 2, 2)
}

/** The curve of one arch, and the underneath of it, which is always damp. */
function arch(brush: Brush, x: number, wide: number) {
  const rise = SPRINGS - CROWN
  for (let across = 0; across < wide; across++) {
    const lean = (across + 0.5) * 2 / wide - 1
    const down = Math.round(rise * Math.sqrt(1 - lean * lean))
    const top = SPRINGS - down
    // Brick above the curve, the ring of it, and the shade under it.
    brush.save()
    brush.beginPath()
    brush.rect(x + across, TOP + 14, 1, top - TOP - 14)
    brush.clip()
    bricks(brush, x + across, TOP + 14, 1, top - TOP - 14)
    brush.restore()
    box(brush, (across + 2) % 7 === 0 ? BRICK.dark : BRICK.light, x + across, top - 6, 1, 6)
    box(brush, PLUM, x + across, top - 7, 1, 1)
    box(brush, BRICK.under, x + across, top, 1, Math.min(9, SPRINGS - top + 2))
    box(brush, PLUM, x + across, top, 1, 1)
  }
}

function bricks(brush: Brush, x: number, y: number, width: number, height: number) {
  stones(brush, x, y, width, height, { width: 11, height: 5 }, { gap: BRICK.gap, faces: [BRICK.face, BRICK.face, BRICK.face, BRICK.light, BRICK.dark] }, 401)
}

/** The top of it, from end to end: a band of stone, a wall to keep the trains in, and weeds nobody can reach. */
function deck(brush: Brush) {
  const wide = END - LEFT
  for (let pier = 0; pier < PIERS.count; pier++)
    bricks(brush, pierAt(pier), TOP + 14, PIERS.wide, SPRINGS - TOP - 16)
  box(brush, PLUM, LEFT, TOP, wide, 16)
  bricks(brush, LEFT, TOP + 5, wide, 7)
  box(brush, '#D9CFC0', LEFT, TOP + 1, wide, 5)
  box(brush, '#EFE7DB', LEFT, TOP + 1, wide, 2)
  for (let joint = LEFT + 18; joint < END; joint += 24)
    box(brush, '#A89C8C', joint, TOP + 1, 1, 5)
  box(brush, '#C9BDAE', LEFT, TOP + 12, wide, 3)
  shade(brush, LEFT, TOP + 16, wide, 4, 0.24)
  for (let weed = 0; weed < wide / 46; weed++) {
    const x = LEFT + 10 + weed * 46 + Math.floor(scatter(weed, 1, 407) * 26)
    oval(brush, '#4F9A4A', x, TOP + 14, 8, 6)
    oval(brush, '#7FBB55', x, TOP + 13, 6, 4)
    if (scatter(weed, 2, 407) < 0.5)
      box(brush, '#F093B4', x + 2, TOP + 12, 2, 2)
  }
  snowAlong(brush, LEFT, TOP + 1, wide, 3)
}

export const TRAIN_OVER = { width: 560, height: 38 }
/** The left of every window in it, and how wide they are. */
export const TRAIN_WINDOWS = { wide: 11, lefts: Array.from({ length: 36 }, (_, window) => Math.floor(window / 6) * 94 + 6 + window % 6 * 14) }

/** The big one, six carriages of it at once, as you see it from underneath: windows, and a line of cream. It never stops here. */
export function paintTrainOver(frame: number) {
  return picture(TRAIN_OVER.width, TRAIN_OVER.height, (brush) => {
    const long = 92
    for (let carriage = 0; carriage < 6; carriage++) {
      const x = carriage * 94
      if (carriage > 0)
        box(brush, '#3A3458', x - 3, 14, 4, 14)
      outlined(brush, '#D8D2C0', x + 2, 0, long - 4, 7)
      box(brush, '#EFEAD9', x + 3, 1, long - 6, 2)
      outlined(brush, '#2F6E8C', x, 5, long, 27)
      box(brush, '#FFE9C4', x + 1, 6, long - 2, 14)
      box(brush, '#48A0BE', x + 1, 20, long - 2, 2)
      box(brush, '#24546E', x + 1, 28, long - 2, 3)
      for (let window = 0; window < 6; window++) {
        outlined(brush, '#33456E', x + 6 + window * 14, 8, 11, 11)
        box(brush, '#FFD98A', x + 7 + window * 14, 9, 9, 9)
        box(brush, '#FFF3C4', x + 7 + window * 14, 9, 4, 3)
        // Somebody at some of them, reading.
        if (scatter(carriage, window, 411) < 0.55)
          passenger(brush, x + 8 + window * 14, scatter(carriage, window, 412))
      }
      for (const wheel of [10, 24, 62, 76])
        turning(brush, x + wheel, frame)
    }
  })
}

/** Its windows after dark, but for the ones that are behind something. Those are left out by number. */
export function paintTrainLit(hidden: readonly number[]) {
  return picture(TRAIN_OVER.width, TRAIN_OVER.height, (brush) => {
    for (const [window, left] of TRAIN_WINDOWS.lefts.entries()) {
      if (hidden.includes(window))
        continue
      const carriage = Math.floor(window / 6)
      box(brush, '#FFD98A', left + 1, 9, 9, 9)
      box(brush, '#FFF3C4', left + 1, 9, 4, 3)
      if (scatter(carriage, window % 6, 411) < 0.55)
        passenger(brush, left + 2, scatter(carriage, window % 6, 412))
    }
  })
}

/** What the train throws on the road as it goes over: six carriages of shade by day, and after dark the light of its windows. */
export function paintTrainBelow(look: string) {
  return picture(TRAIN_OVER.width, 26, (brush) => {
    for (let carriage = 0; carriage < 6; carriage++) {
      const x = carriage * 94
      if (look === 'shade') {
        shade(brush, x, 2, 92, 22, 0.24)
        shade(brush, x + 3, 0, 86, 26, 0.1)
        if (carriage > 0)
          shade(brush, x - 2, 11, 2, 6, 0.24)
        continue
      }
      for (let window = 0; window < 6; window++) {
        box(brush, 'rgba(255, 217, 138, 0.5)', x + 6 + window * 14, 4, 11, 17)
        box(brush, 'rgba(255, 233, 168, 0.5)', x + 8 + window * 14, 6, 7, 13)
      }
    }
  })
}

function passenger(brush: Brush, x: number, roll: number) {
  const hair = ['#5A3827', '#E2A33C', '#1C182C', '#D9D6DE'][Math.floor(roll * 4)]!
  box(brush, hair, x + 1, 11, 5, 3)
  box(brush, '#DDA27C', x + 2, 13, 4, 2)
  box(brush, ['#D8463C', '#2B9C8F', '#8E5BB0'][Math.floor(roll * 9) % 3]!, x + 1, 15, 6, 3)
}

function turning(brush: Brush, x: number, frame: number) {
  oval(brush, PLUM, x, 29, 9, 9)
  oval(brush, '#6B748A', x + 1, 30, 7, 7)
  box(brush, '#C9CED8', frame % 2 === 0 ? x + 4 : x + 2, frame % 2 === 0 ? 30 : 33, frame % 2 === 0 ? 1 : 5, frame % 2 === 0 ? 7 : 1)
}

/**
 * The foot of the pier at the end of the lane, 44 by 30: an iron shoe on four mats, two of them where you can see. The old
 * ones are as thin as toast, and there is a gap.
 */
export function paintFoot(look: string) {
  const isThick = look !== 'broken'
  const squash = look === 'squashed' ? 1 : 0
  return picture(44, 30, (brush) => {
    shade(brush, 0, 26, 44, 4, 0.3)
    // Lifted out of the ground, so that you can see what it stands on.
    outlined(brush, '#6E6286', 2, 17, 40, 12)
    box(brush, '#4A4160', 3, 18, 38, 4)
    outlined(brush, '#8E8598', 0, 25, 44, 5)
    box(brush, '#B3A9BC', 1, 26, 42, 1)
    const top = isThick ? 8 + squash : 12
    for (const x of [4, 26]) {
      if (isThick) {
        outlined(brush, '#F2B53A', x, top + 6, 14, 12 - squash)
        box(brush, '#FFE09A', x + 1, top + 7, 12, 3)
        for (const rib of [10, 13])
          box(brush, '#C98622', x + 1, top + rib - squash, 12, 1)
      }
      else {
        // Toast.
        outlined(brush, '#6E5A4A', x, 22, 14, 4)
        box(brush, '#8A6B4A', x + 1, 23, 12, 1)
        box(brush, '#4A3B34', x + 4, 23, 3, 2)
      }
    }
    outlined(brush, '#4F6FA8', 1, top, 42, 8)
    box(brush, '#7DB2E0', 2, top + 1, 40, 2)
    box(brush, '#33456E', 2, top + 6, 40, 1)
    for (const bolt of [5, 15, 26, 36])
      outlined(brush, '#C9CED8', bolt, top + 2, 4, 4)
    // The bottom of the brick, sitting on it.
    box(brush, PLUM, 5, 0, 34, top)
    within(brush, 6, 0, 32, top, () => stones(brush, 6, 0, 32, 14, { width: 11, height: 5 }, { gap: BRICK.gap, faces: [BRICK.face, BRICK.light, BRICK.face] }, 403))
    shade(brush, 30, 0, 8, top, 0.22)
    if (!isThick) {
      // Dust, and somebody's folded newspaper.
      outlined(brush, CREAM, 19, 22, 7, 4)
      box(brush, '#8E8598', 20, 23, 4, 1)
    }
  })
}
