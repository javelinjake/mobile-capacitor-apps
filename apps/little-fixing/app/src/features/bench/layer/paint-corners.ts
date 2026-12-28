import type { Corner } from '@ld/little-fixing-core'
import type { Brush } from '@/world/art/paint'
import { LAST_TURN, paperAt } from '@ld/little-fixing-core'
import { ICON_SIZE, silhouette } from '@/world/art/icons'
import { carve } from '@/world/art/mat/carve'
import { BED, BRASS, HOT, MAT_SHADOW, PAPER_FOLDS, PAPER_LINES, TICK } from '@/world/art/mat/paints'
import { box, CREAM, outlined, picture, PLUM } from '@/world/art/paint'

/** The bed from above. The nozzle is over whichever corner you turned last, and the paper there says how close it is. */

const KNOB = 11
const PAPER = { widest: 30, height: 20 }
/** The knob turns this far round from its first stop to its last, in turns, and starts at the bottom left. */
const TURNS = 0.75
const FROM = 0.375

function paintKnob(at: number): HTMLCanvasElement {
  const turn = (FROM + at / LAST_TURN * TURNS) * Math.PI * 2
  return carve(KNOB * 2, KNOB * 2, (left, top) => {
    const [x, y] = [left + 0.5 - KNOB, top + 0.5 - KNOB]
    const out = Math.hypot(x, y)
    const grip = KNOB - (Math.floor((Math.atan2(y, x) / Math.PI + 1) * 9) % 2)
    if (out > grip)
      return null
    // A line on it, to show which way it points.
    const along = x * Math.cos(turn) + y * Math.sin(turn)
    if (along > 2 && Math.abs(x * Math.sin(turn) - y * Math.cos(turn)) < 1.3 && out < KNOB - 1.5)
      return PLUM
    return out > KNOB - 3 ? (x + y < 0 ? BRASS.lit : BRASS.shade) : BRASS.face
  }).picture
}

/** Straight when it drags, askew when it is loose, and rucked up when it is stuck. */
function paintPaper(brush: Brush, paper: ReturnType<typeof paperAt>, x: number, y: number, width: number) {
  const { height } = PAPER
  const [left, top] = [x - width / 2, y - height / 2]
  if (paper === 'loose') {
    for (let row = 0; row < height; row++) {
      const lean = Math.round((row - height / 2) * 0.35)
      box(brush, PLUM, left + lean - 1, top + row, width + 2, 1)
      box(brush, row === 0 || row === height - 1 ? PLUM : CREAM, left + lean, top + row, width, 1)
    }
    return
  }
  outlined(brush, CREAM, left - 1, top - 1, width + 2, height + 2)
  if (paper === 'drags') {
    for (let row = 4; row < height - 2; row += 4)
      box(brush, PAPER_LINES, left + 3, top + row, width - 6, 1)
    return
  }
  for (let fold = 0; fold * 7 < width - 6; fold++) {
    for (let row = 1; row < height - 1; row++)
      box(brush, PAPER_FOLDS[fold % 2]!, left + 4 + fold * 7 + (row % 6 < 3 ? 0 : 1), top + row, 2, 1)
  }
}

export function createCornersPainter(width: number, height: number, part: string) {
  const [wide, tall] = [Math.min(width - 16, Math.round(height * 1.7)), height - 14]
  const [left, top] = [Math.round((width - wide) / 2), Math.round((height - tall) / 2)]
  const bed = picture(width, height, (brush) => {
    box(brush, MAT_SHADOW, left + 4, top + 5, wide, tall)
    outlined(brush, BED.shade, left, top, wide, tall)
    outlined(brush, BED.face, left + 5, top + 5, wide - 10, tall - 10)
    box(brush, BED.edge, left + 6, top + 6, wide - 12, 1)
    for (let across = 16; across < wide - 12; across += 16)
      box(brush, BED.rule, left + across, top + 7, 1, tall - 14)
    for (let down = 16; down < tall - 12; down += 16)
      box(brush, BED.rule, left + 6, top + down, wide - 12, 1)
    // Where it is going to go, a whole number of times the size of its icon.
    const times = Math.max(1, Math.floor(Math.min(wide * 0.42, tall - 4 * KNOB - 16) / ICON_SIZE))
    brush.imageSmoothingEnabled = false
    brush.drawImage(silhouette(part, BED.ghost), left + Math.round((wide - times * ICON_SIZE) / 2), top + Math.round((tall - times * ICON_SIZE) / 2), times * ICON_SIZE, times * ICON_SIZE)
  })
  const knobs = new Map<number, HTMLCanvasElement>()
  const knob = (at: number) => {
    const made = knobs.get(at) ?? paintKnob(at)
    knobs.set(at, made)
    return made
  }
  const inset = { x: KNOB + 7, y: KNOB + 6 }
  // Never so wide that two slips meet in the middle.
  const paperWide = Math.min(PAPER.widest, 2 * Math.floor((wide / 2 - inset.x - KNOB - 12) / 2))
  const place = (corner: number) => ({
    x: corner % 2 === 0 ? left + inset.x : left + wide - inset.x,
    y: corner < 2 ? top + inset.y : top + tall - inset.y,
    inwards: corner % 2 === 0 ? 1 : -1,
  })

  return (brush: Brush, corners: readonly Corner[], last: number | null) => {
    brush.clearRect(0, 0, width, height)
    brush.drawImage(bed, 0, 0)
    corners.forEach((corner, index) => {
      const { x, y, inwards } = place(index)
      const paper = paperAt(corner)
      const across = x + inwards * (KNOB + 4 + paperWide / 2)
      paintPaper(brush, paper, across, y, paperWide)
      brush.drawImage(knob(corner.at), x - KNOB - 1, y - KNOB - 1)
      if (paper === 'drags')
        tick(brush, across - 4, y - 3)
      if (last === index)
        paintTip(brush, across + inwards * 9, y)
    })
  }
}

/** The nozzle, from above. */
function paintTip(brush: Brush, x: number, y: number) {
  outlined(brush, HOT.face, x - 5, y - 5, 10, 10)
  outlined(brush, BRASS.face, x - 3, y - 3, 6, 6)
}

function tick(brush: Brush, x: number, y: number) {
  for (const [across, down] of [[0, 3], [1, 4], [2, 5], [3, 4], [4, 3], [5, 2], [6, 1], [7, 0]] as const)
    box(brush, TICK, x + across, y + down, 1, 2)
}
