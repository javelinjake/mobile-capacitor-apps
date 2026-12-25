import type { Brush } from '../paint'
import { oval, roundThing } from '../kit/shapes'
import { box, CORAL, outlined, picture, PLUM, scatter, shade } from '../paint'

/** The lens itself, and the ring under it that turns it, which wants a gear in eight pieces. */

/** `foot` is how much of a picture is below the middle of the ring, which is where they both go. */
export const LENS = { wide: 112, tall: 117, foot: 7 }
export const LENS_RING = { wide: LENS.wide, tall: 57, foot: 30 }
const MIDDLE = LENS.wide / 2
/** The ring, seen from above and a bit in front. */
const RING = { y: LENS_RING.tall - LENS_RING.foot, wide: 104, tall: 46, inner: 0.66 }
/** Where the pedestal stands in the middle of it. */
const STANDS = LENS.tall - LENS.foot
const GOLD = { light: '#FFE9A8', face: '#F2B53A', dark: '#C98622', edge: '#94601A' }
const IRON = { light: '#8FA9D8', main: '#4F6FA8', dark: '#33456E' }
const BRASS = { light: '#FFE08A', main: '#E9B13F', shade: '#B27F26' }

/** The glass on its pedestal. `turn` is how far round it is, with eight to one of the ring's places. */
export function paintGreatLens(turn: number) {
  return picture(LENS.wide, LENS.tall, (brush) => {
    pedestal(brush)
    glass(brush, turn)
  })
}

/**
 * The ring, flat on the floor. `look` is how many pieces are in, and then how far round it is: "3/0", or "8/5". There are
 * eight places, and it only starts to move once they have all been filled. Its teeth stick up, so it has a thickness.
 */
export function paintLensRing(look: string) {
  const [pieces, turn] = look.split('/').map(Number) as [number, number]
  return picture(LENS_RING.wide, LENS_RING.tall, (brush) => {
    for (let y = 0; y < LENS_RING.tall; y++) {
      for (let x = 0; x < LENS_RING.wide; x++) {
        const [across, down] = [x - MIDDLE + 0.5, y - RING.y]
        const colour = gearAt(across, down, pieces, turn) ?? edgeAt(across, down, pieces, turn)
        if (colour)
          box(brush, colour, x, y, 1, 1)
      }
    }
  })
}

function spotAt(across: number, down: number, turn: number) {
  // As if from straight above, or the pieces at the sides come out narrower than the ones in front.
  const [x, y] = [across / (RING.wide / 2), down / (RING.tall / 2)]
  const out = Math.hypot(x, y)
  // Once round is 8, clockwise from the front. Sixteen on, so it is never less than nothing however far it has turned.
  const round = ((Math.atan2(-x, y) / Math.PI * 4) + 16 - (turn / 8)) % 8
  return { out, round }
}

function gearAt(across: number, down: number, pieces: number, turn: number): string | undefined {
  const { out, round } = spotAt(across, down, turn)
  if (out < RING.inner || out > 1.06)
    return undefined
  const isTooth = Math.floor(round * 4) % 2 === 0
  const share = round % 1
  if (round >= pieces) {
    // Eight empty seats, with a bolt hole in each.
    if (out > 1)
      return undefined
    if (out > 0.95 || out < RING.inner + 0.04 || share < 0.03 || share > 0.97)
      return '#6F6AA8'
    return Math.abs(share - 0.5) < 0.05 && Math.abs(out - 0.82) < 0.07 ? '#1E1B3C' : '#28254E'
  }
  if (out > 0.97 && !isTooth)
    return undefined
  if (share < 0.025 || share > 0.975)
    return GOLD.edge
  if (Math.abs(share - 0.5) < 0.05 && Math.abs(out - 0.8) < 0.06)
    return '#8FA9D8'
  if (out > 0.93)
    return down < 0 ? GOLD.dark : GOLD.light
  return out < RING.inner + 0.06 ? GOLD.dark : GOLD.face
}

/** The side of it that is towards you: the same shape again, four further down. */
function edgeAt(across: number, down: number, pieces: number, turn: number): string | undefined {
  for (let up = 1; up <= 5; up++) {
    const { round } = spotAt(across, down - up, turn)
    if (gearAt(across, down - up, pieces, turn))
      return round < pieces ? (up === 5 ? PLUM : GOLD.edge) : (up === 5 ? PLUM : '#3D3970')
  }
  return undefined
}

function pedestal(brush: Brush) {
  outlined(brush, IRON.dark, MIDDLE - 19, STANDS - 18, 38, 24)
  box(brush, IRON.main, MIDDLE - 18, STANDS - 17, 26, 22)
  box(brush, IRON.light, MIDDLE - 14, STANDS - 17, 4, 22)
  for (const rivet of [-12, 0, 12])
    box(brush, '#A9BCE4', MIDDLE + rivet, STANDS, 2, 2)
  outlined(brush, BRASS.main, MIDDLE - 24, STANDS - 23, 48, 7)
  box(brush, BRASS.light, MIDDLE - 23, STANDS - 22, 46, 1)
  box(brush, BRASS.shade, MIDDLE - 23, STANDS - 18, 46, 1)
}

const GLASS = { x: MIDDLE - 33, y: 6, wide: 66, tall: 82 }

/** Egg-shaped, in a brass cage, with a bullseye in each of its four sides. They come round one after another. */
function glass(brush: Brush, turn: number) {
  const { x, y, wide, tall } = GLASS
  roundThing(brush, BRASS.main, x - 2, y - 2, wide + 4, tall + 4)
  oval(brush, '#5F9DC0', x, y, wide, tall)
  // Rings of glass stacked up, each with a bright edge.
  for (let row = 5; row < tall - 4; row += 6) {
    const half = Math.round(wide / 2 * Math.sqrt(1 - ((row - tall / 2) / (tall / 2)) ** 2)) - 1
    box(brush, '#A9DBEC', MIDDLE - half, y + row, half * 2, 2)
    box(brush, '#4A84AC', MIDDLE - half, y + row + 4, half * 2, 1)
  }
  for (let side = 0; side < 4; side++)
    bullseye(brush, (side + turn / 8) / 4 * Math.PI * 2 - Math.PI)
  outlined(brush, BRASS.main, MIDDLE - 12, 0, 24, 8)
  box(brush, BRASS.light, MIDDLE - 11, 1, 22, 1)
  outlined(brush, BRASS.main, x - 1, y + tall / 2 - 2, wide + 2, 4)
  box(brush, BRASS.light, x, y + tall / 2 - 1, wide, 1)
  for (let glint = 0; glint < 13; glint++)
    box(brush, '#FFFFFF', x + 21 - glint, y + 9 + glint, glint % 5 === 4 ? 3 : 2, 1)
}

/** How far round a side is decides how wide it looks. Behind, you do not see it at all. */
function bullseye(brush: Brush, angle: number) {
  const face = Math.cos(angle)
  if (face < 0.12)
    return
  const middle = MIDDLE + Math.sin(angle) * (GLASS.wide / 2 - 5)
  const down = GLASS.y + GLASS.tall / 2
  for (const [size, colour] of [[42, '#3F7BA6'], [38, '#BFE6F7'], [31, '#6FB0D0'], [26, '#D3EEF6'], [18, '#8FCBE4'], [12, '#F2FCFF']] as const) {
    const wide = Math.max(2, Math.round(size * face))
    oval(brush, colour, Math.round(middle - wide / 2), Math.round(down - size * 0.62), wide, Math.round(size * 1.24))
  }
  // The brass post between this side and the next.
  const post = Math.sin(angle + Math.PI / 4)
  const tall = Math.round((GLASS.tall - 6) * Math.sqrt(1 - post ** 2))
  if (Math.cos(angle + Math.PI / 4) > 0.2)
    box(brush, BRASS.shade, Math.round(MIDDLE + post * (GLASS.wide / 2 - 1)) - 1, down - Math.round(tall / 2), 2, tall)
}

/** The lamp inside it lit, the same size, for a sprite that shines. */
export function paintGreatLensLit(turn: number) {
  return picture(LENS.wide, LENS.tall, (brush) => {
    const { x, y, wide, tall } = GLASS
    oval(brush, 'rgba(255, 226, 150, 0.55)', x, y, wide, tall)
    oval(brush, '#FFE9A8', x + 11, y + 13, wide - 22, tall - 26)
    for (let side = 0; side < 4; side++) {
      const angle = (side + turn / 8) / 4 * Math.PI * 2 - Math.PI
      const face = Math.cos(angle)
      if (face < 0.12)
        continue
      const middle = MIDDLE + Math.sin(angle) * (wide / 2 - 7)
      const across = Math.max(2, Math.round(34 * face))
      oval(brush, '#FFF6D2', Math.round(middle - across / 2), y + tall / 2 - 20, across, 40)
    }
    oval(brush, '#FFFFFF', MIDDLE - 11, y + tall / 2 - 15, 22, 30)
    box(brush, BRASS.main, x, y + tall / 2 - 1, wide, 2)
  })
}

/** Forty-one bits of an old gear in a neat row, smallest first: 34 by 14. */
export function paintOldGear() {
  return picture(34, 14, (brush) => {
    shade(brush, 0, 11, 34, 3, 0.3)
    for (let bit = 0; bit < 9; bit++) {
      const size = 2 + Math.floor(bit / 2)
      const x = 1 + Math.round(bit * 3.5)
      box(brush, PLUM, x - 1, 11 - size, size + 1, size + 2)
      box(brush, scatter(bit, 1, 731) < 0.5 ? '#8B83B0' : '#A79DC8', x, 12 - size, size - 1, size)
    }
    for (let crumb = 0; crumb < 8; crumb++)
      box(brush, '#8B83B0', 2 + crumb * 4, 12 + crumb % 2, 1, 1)
  })
}

/** A brass telescope on three legs, pointing at the hill, 26 by 38. There is a dome up there with one pointing back. */
export function paintSpyglass() {
  return picture(28, 38, (brush) => {
    shade(brush, 4, 33, 20, 5, 0.3)
    for (const [from, to] of [[13, 5], [14, 14], [15, 23]] as const) {
      for (let down = 0; down < 22; down++)
        box(brush, PLUM, Math.round(from + (to - from) * down / 22) - 1, 14 + down, 3, 1)
      for (let down = 0; down < 21; down++)
        box(brush, '#B87B50', Math.round(from + (to - from) * down / 22), 14 + down, 1, 1)
    }
    for (let along = 0; along < 25; along++) {
      const wide = along < 9 ? 5 : along < 18 ? 7 : 9
      const y = Math.round(16 - along * 0.42 - wide / 2)
      box(brush, PLUM, 1 + along, y - 1, 1, wide + 2)
      box(brush, along % 9 < 2 ? BRASS.shade : BRASS.main, 1 + along, y, 1, wide)
      box(brush, BRASS.light, 1 + along, y, 1, 2)
    }
    box(brush, '#A9D6E8', 25, 2, 1, 8)
  })
}

/** A tin of polish and a cloth. Somebody has been up every week, all this time. 16 by 12. */
export function paintPolish() {
  return picture(18, 12, (brush) => {
    shade(brush, 0, 9, 18, 3, 0.3)
    outlined(brush, CORAL, 1, 2, 8, 8)
    box(brush, '#FFF8EA', 2, 5, 6, 2)
    outlined(brush, BRASS.main, 1, 0, 8, 4)
    outlined(brush, '#FFE08A', 8, 6, 9, 5)
    box(brush, '#FFF8EA', 9, 7, 4, 1)
  })
}
