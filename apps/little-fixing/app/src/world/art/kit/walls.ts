import type { Brush } from '../paint'
import { box, PLUM, scatter } from '../paint'
import { stones, within } from './shapes'

/** The fronts of buildings, as you see them from in front: the wall and what it is made of. */

interface WallTones {
  face: string
  /** Between the bricks, and under the eaves. */
  gap: string
  /** The odd brick that catches the sun. */
  light: string
  /** Round a door or a window. */
  trim: string
}

export const WALLS = {
  /** Your own house. */
  brick: { face: '#C46A50', gap: '#A9543D', light: '#DB8468', trim: '#FFF3DC' },
  cream: { face: '#F6E7C8', gap: '#E2CDA2', light: '#FFF8EA', trim: '#FFFFFF' },
  blue: { face: '#B9D3DC', gap: '#98B8C4', light: '#D6E8EE', trim: '#FFF8EA' },
  mint: { face: '#CFE3DC', gap: '#A9C7BD', light: '#E8F4EF', trim: '#FFFFFF' },
  peach: { face: '#F0C3A0', gap: '#D9A27C', light: '#FBDCC2', trim: '#FFF8EA' },
  lilac: { face: '#CBC3DF', gap: '#A9A0C4', light: '#E2DCF0', trim: '#FFF8EA' },
  /** The station, and the old end of the high street. */
  sandstone: { face: '#D9AA7C', gap: '#C48F62', light: '#E9C39A', trim: '#FFF3DC' },
  /** The works: dark, and never been cleaned. */
  works: { face: '#8E4F48', gap: '#6E3A38', light: '#A5635A', trim: '#CFC4B8' },
  /** The arcade. */
  purple: { face: '#5E3A7A', gap: '#4B2D66', light: '#7A5299', trim: '#E8604E' },
  /** The observatory and the lighthouse. */
  stone: { face: '#DAD2CC', gap: '#BDB3AF', light: '#EDE7E2', trim: '#FFF8EA' },
} satisfies Record<string, WallTones>

export type WallPaint = keyof typeof WALLS

/** Bricks are 10 by 4. Painted walls show them only here and there. Boards are 6 deep. Tin is ribbed. Blocks are 20 by 10. */
export type Finish = 'bricks' | 'painted' | 'boards' | 'blocks'

/** A wall seen from in front, with the plum line down each side and along the bottom, and the shade of the eaves along the top. Those lines are inside the size. */
export function wall(brush: Brush, x: number, y: number, width: number, height: number, paint: WallPaint = 'brick', finish: Finish = 'bricks') {
  const { face, gap, light } = WALLS[paint]
  box(brush, PLUM, x, y, width, height)
  within(brush, x + 1, y, width - 2, height - 1, () => {
    if (finish === 'bricks')
      bricks(brush, x, y, width, height, WALLS[paint])
    else if (finish === 'blocks')
      stones(brush, x, y, width, height, { width: 20, height: 10 }, { gap, faces: [face, face, light] }, 173)
    else if (finish === 'boards')
      weatherboards(brush, x, y, width, height, WALLS[paint])
    else
      painted(brush, x, y, width, height, WALLS[paint])
    box(brush, gap, x, y, width, 3)
    box(brush, 'rgba(32, 18, 58, 0.16)', x, y, width, 2)
  })
}

/** From the bottom up, so the last row is whole however tall the wall is. */
function bricks(brush: Brush, x: number, y: number, width: number, height: number, { face, gap, light }: WallTones) {
  box(brush, face, x, y, width, height)
  for (let row = 0; row * 4 < height; row++) {
    const top = y + height - 1 - (row + 1) * 4
    box(brush, gap, x, top + 3, width, 1)
    for (let across = x + 1 + (row % 2) * 5; across < x + width; across += 10) {
      box(brush, gap, across + 9, top, 1, 3)
      if (scatter(across, top, 171) < 0.07)
        box(brush, light, across, top, 9, 3)
    }
  }
}

/** Smooth, with a few bricks showing where the paint is thin. */
function painted(brush: Brush, x: number, y: number, width: number, height: number, { face, gap, light }: WallTones) {
  box(brush, face, x, y, width, height)
  for (let row = 0; row * 4 < height; row++) {
    const top = y + height - 1 - (row + 1) * 4
    for (let cell = 0; cell * 10 < width; cell++) {
      const left = x + 1 + cell * 10 + (row % 2) * 5
      // Thin in patches rather than everywhere: two rolls, one for the patch and one for the brick.
      const isPatch = scatter(Math.floor((left + row) / 22), Math.floor((top + 3) / 13), 175) < 0.36
      if (isPatch && scatter(cell, top, 176) < 0.72) {
        box(brush, gap, left, top + 3, 10, 1)
        box(brush, gap, left + 9, top, 1, 3)
      }
      else if (scatter(cell, top, 177) < 0.05) {
        box(brush, light, left, top, 6, 2)
      }
    }
  }
}

function weatherboards(brush: Brush, x: number, y: number, width: number, height: number, { face, gap, light }: WallTones) {
  box(brush, face, x, y, width, height)
  for (let top = y + height - 7; top > y - 6; top -= 6) {
    box(brush, light, x, top, width, 1)
    box(brush, gap, x, top + 5, width, 1)
    box(brush, gap, x + 8 + Math.floor(scatter(top, x, 179) * (width - 16)), top, 1, 5)
  }
}

/** Paints for `tinWall`. */
export const TIN = {
  teal: { face: '#4BA0AE', rib: '#3E8F9A', light: '#63B4BC', foot: '#2F7E8E' },
  rust: { face: '#B9714F', rib: '#A05B3D', light: '#CF8B68', foot: '#7F4530' },
  grey: { face: '#A9B4C2', rib: '#94A0B0', light: '#C3CCD8', foot: '#6F7A8C' },
}

/** Ribbed iron, for the works and the sheds: wall and dark foot, no outline. */
export function tinWall(brush: Brush, x: number, y: number, width: number, height: number, tones: { face: string, rib: string, light: string, foot: string } = TIN.teal) {
  within(brush, x, y, width, height, () => {
    box(brush, tones.face, x, y, width, height)
    for (let across = Math.floor(x / 6) * 6; across < x + width; across += 6) {
      box(brush, tones.rib, across + 4, y, 2, height)
      box(brush, tones.light, across, y, 1, height)
    }
    box(brush, tones.foot, x, y + height - 6, width, 6)
  })
}

/** The stone band along the foot of a wall, 6 tall. y is its top. */
export function plinth(brush: Brush, x: number, y: number, width: number, colour: 'stone' | 'dark' = 'stone') {
  const [face, light, dark] = colour === 'stone' ? ['#C2B6A6', '#D9CFC0', '#A09382'] : ['#5A5368', '#726A82', '#453F55']
  box(brush, face, x, y, width, 6)
  box(brush, light, x, y, width, 1)
  box(brush, dark, x, y + 5, width, 1)
  for (let joint = x + 13; joint < x + width - 2; joint += 17)
    box(brush, dark, joint, y + 1, 1, 4)
}

/** A line of darker brick with a light one under it, between two floors: 3 tall. */
export function band(brush: Brush, x: number, y: number, width: number, paint: WallPaint = 'brick') {
  box(brush, WALLS[paint].gap, x, y, width, 1)
  box(brush, WALLS[paint].light, x, y + 1, width, 2)
}

/** 4 wide, down the edge of a wall. The bottom kicks out to the right. */
export function drainpipe(brush: Brush, x: number, y: number, height: number, colour: 'iron' | 'white' = 'iron') {
  const [face, light, dark] = colour === 'iron' ? ['#4A5A80', '#6F8FCB', '#33456E'] : ['#E7DCCB', '#FFF8EA', '#C9B78E']
  box(brush, dark, x, y, 4, height)
  box(brush, face, x, y, 3, height)
  box(brush, light, x, y, 1, height)
  for (let bracket = y + 8; bracket < y + height - 8; bracket += 22)
    box(brush, dark, x - 1, bracket, 6, 2)
  box(brush, dark, x - 1, y, 6, 3)
  box(brush, face, x + 2, y + height - 3, 4, 2)
  box(brush, dark, x + 2, y + height - 1, 4, 1)
}

/** One stone step in front of a door, 5 tall. */
export function doorstep(brush: Brush, x: number, y: number, width: number) {
  box(brush, 'rgba(32, 18, 58, 0.24)', x, y + 5, width, 1)
  box(brush, '#D9CFC0', x, y, width, 3)
  box(brush, '#EFE7DB', x, y, width, 1)
  box(brush, '#A89C8C', x, y + 3, width, 2)
}
