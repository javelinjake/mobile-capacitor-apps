import type { Tone } from './colours'
import type { Look } from './looks'
import { box, CORAL, courses, scatter } from '../paint'
import { tones } from './colours'
import { within } from './shapes'

/** What the back wall is made of. Each of these gives you a look to hand to `roomShell`. Any size, no seams. */

/** Wallpaper in upright stripes, `wide` pixels each. With `spot`, tiny squares of that colour, as in your bedroom. */
export function striped(light: string, dark: string, { wide = 8, spot }: { wide?: number, spot?: string } = {}): Look {
  return (brush, x, y, width, height) => within(brush, x, y, width, height, () => {
    for (let stripe = 0; stripe * wide < width; stripe++)
      box(brush, stripe % 2 === 0 ? light : dark, x + stripe * wide, y, wide, height)
    if (spot) {
      for (let across = 0; across < width; across += 16) {
        for (let down = 0; down * 10 < height; down++)
          box(brush, spot, x + across + (down % 2 === 0 ? 3 : 11), y + 5 + down * 10, 2, 2)
      }
    }
  })
}

/** Wallpaper with a sprig of flowers on it, in rows that miss each other. For Len and Mrs Lall. */
export function sprigged(ground: string, leaf: string, petal: string): Look {
  return (brush, x, y, width, height) => within(brush, x, y, width, height, () => {
    box(brush, ground, x, y, width, height)
    for (let row = 0; row * 11 < height; row++) {
      for (let across = row % 2 === 0 ? 3 : 10; across < width; across += 14) {
        const top = y + 4 + row * 11
        box(brush, leaf, x + across + 1, top + 2, 1, 3)
        box(brush, leaf, x + across - 1, top + 3, 2, 1)
        box(brush, leaf, x + across + 2, top + 2, 2, 1)
        box(brush, petal, x + across, top, 3, 2)
        box(brush, 'rgba(255, 255, 255, 0.6)', x + across + 1, top, 1, 1)
      }
    }
  })
}

/** Painted boards or plaster: one colour with a thin line every 8. The kitchen's. */
export function painted(colour: string, line: string): Look {
  return (brush, x, y, width, height) => {
    box(brush, colour, x, y, width, height)
    for (let across = 4; across < width; across += 8)
      box(brush, line, x + across, y, 1, height)
  }
}

/** Bathroom tiles, 8 by 7. `accent` colours every other tile along one row, counted from the top. */
export function tiled({ tile = '#F6F1E4', shine = '#FFFDF4', grout = '#D5DCD6', accent = '#8FD6CC', row: accentRow = 3 }: { tile?: string, shine?: string, grout?: string, accent?: string, row?: number } = {}): Look {
  return (brush, x, y, width, height) => within(brush, x, y, width, height, () => {
    box(brush, grout, x, y, width, height)
    for (let row = 0; row * 7 < height; row++) {
      for (let column = 0; column * 8 < width; column++) {
        const isAccent = row === accentRow && column % 2 === 0
        box(brush, isAccent ? accent : tile, x + column * 8, y + row * 7, 7, 6)
        if (isAccent)
          box(brush, 'rgba(255, 255, 255, 0.45)', x + column * 8, y + row * 7, 7, 1)
        else if (scatter(column, row, 3) > 0.72)
          box(brush, shine, x + column * 8, y + row * 7, scatter(column, row, 4) > 0.5 ? 3 : 7, 2)
      }
    }
  })
}

/** Brick, 13 by 5 as in the station. `tones` are picked brick by brick. */
export function bricked(gap: string, tones: readonly string[], salt = 0): Look {
  return (brush, x, y, width, height) => courses(brush, { x, y, width, height }, { width: 13, height: 5 }, gap, tones, salt)
}

/** Big stones, 20 by 10, for the lighthouse and the observatory. */
export function stoned(gap: string, tones: readonly string[], salt = 0): Look {
  return (brush, x, y, width, height) => courses(brush, { x, y, width, height }, { width: 20, height: 10 }, gap, tones, salt)
}

/** Ribbed tin, for the works and the garage. */
export function tinned(rib: string, light: string, main: string): Look {
  return (brush, x, y, width, height) => {
    box(brush, main, x, y, width, height)
    for (let across = 0; across < width; across += 6) {
      box(brush, rib, x + across, y, Math.min(2, width - across), height)
      if (across + 2 < width)
        box(brush, light, x + across + 2, y, 1, height)
    }
  }
}

/** Upright planks, 9 or 10 wide, with a knot here and there. For the chandlery, sheds and the tram. */
export function planked(colours: readonly string[], gap: string, salt = 0): Look {
  return (brush, x, y, width, height) => within(brush, x, y, width, height, () => {
    let across = 0
    for (let plank = 0; across < width; plank++) {
      const wide = 9 + Math.floor(scatter(plank, 1, salt) * 3)
      box(brush, colours[Math.floor(scatter(plank, 2, salt) * colours.length)]!, x + across, y, wide - 1, height)
      box(brush, gap, x + across + wide - 1, y, 1, height)
      if (scatter(plank, 3, salt) > 0.45)
        box(brush, gap, x + across + 3, y + 4 + Math.floor(scatter(plank, 4, salt) * (height - 8)), 2, 1)
      across += wide
    }
  })
}

/** Papers and paints ready made. */
export const PAPERS = {
  /** Your bedroom. */
  sand: striped('#F0D9B4', '#E7C99C', { spot: '#EDB092' }),
  /** Your shop, and the café. */
  mint: striped('#CFE3DC', '#C2D9D1', { wide: 10 }),
  rose: striped('#F3D6CF', '#EBC5BD', { spot: '#D98A86' }),
  sky: striped('#D3E4EE', '#C4D8E6', { spot: '#8FB4CF' }),
  butter: striped('#F8E5B0', '#F1D898', { wide: 10 }),
  sprig: sprigged('#F2E3C6', '#7FA86C', '#D9786E'),
  /** Mrs Lall's: dark, with gold on it. */
  damson: sprigged('#7C4A66', '#C69A5A', '#E7C27B'),
  bluebell: sprigged('#DCE6EC', '#6E9C78', '#6F8FD0'),
  /** The kitchen's paint. */
  sage: painted('#DCE7DA', '#CBDACB'),
  cream: painted('#F3E7CC', '#E6D6B4'),
  lilac: painted('#DDD6EA', '#CEC5DE'),
  tiles: tiled(),
  /** The same tiles in the café's yellow. */
  cafeTiles: tiled({ accent: '#F6C95F', row: 2 }),
  brick: bricked('#C48450', ['#E0A870', '#D99C65', '#D99C65', '#D3945C']),
  whiteBrick: bricked('#D3CCC2', ['#EFE8DC', '#EAE2D4', '#F4EEE3']),
  redBrick: bricked('#A9543D', ['#C46A50', '#C46A50', '#CB7358', '#BC6149']),
  tin: tinned('#3C869D', '#6BB3C7', '#4997AF'),
  greyTin: tinned('#8A93A8', '#C3CAD6', '#A7AFC0'),
  stone: stoned('#B5ABAE', ['#CEC6C8', '#CEC6C8', '#D5CDCE', '#C7BEC1']),
  planks: planked(['#D2A46C', '#CB9B62', '#D9AD76'], '#A87B48'),
  /** Dov's: driftwood, painted once. */
  bluePlanks: planked(['#7FA7BC', '#769EB4', '#88B0C3'], '#5C8299'),
  whitePlanks: planked(['#F0E9DA', '#EAE1CF', '#F5EFE2'], '#CFC3AA'),
  /** The arcade, and the dome. */
  night: striped('#4B3E78', '#443770', { wide: 10, spot: '#7D6BB8' }),
} as const satisfies Record<string, Look>

/** The bottom of a wall. `tall` is in art pixels, and comes out of the height of the wall. */
export interface Foot {
  tall: number
  paint: Look
}

/** A skirting board, 6 tall. */
export function skirting(light: string, main: string): Foot {
  return {
    tall: 6,
    paint: (brush, x, y, width) => {
      box(brush, light, x, y, width, 1)
      box(brush, main, x, y + 1, width, 5)
    },
  }
}

/** Panelling to the height of a chair, 20 tall, as in your shop. */
export function panelling(tone: Tone, tall = 20): Foot {
  const { light, main, shade } = tones(tone)
  return { tall, paint: (brush, x, y, width, height) => {
    box(brush, main, x, y, width, height)
    for (let across = 6; across < width; across += 16)
      box(brush, shade, x + across, y + 4, 1, height - 6)
    box(brush, light, x, y, width, 2)
    box(brush, shade, x, y + height - 2, width, 2)
  } }
}

/** Half a wall of tiles with a coloured edge along the top, for the café and the canteen. */
export function tiledFoot(edge: string, tall = 22, look: Look = tiled({ row: -1 })): Foot {
  return {
    tall,
    paint: (brush, x, y, width, height) => {
      look(brush, x, y + 2, width, height - 4)
      box(brush, edge, x, y, width, 2)
      box(brush, '#B9A98F', x, y + height - 2, width, 2)
    },
  }
}

export const FEET = {
  brown: skirting('#B87A52', '#8A5A3C'),
  teal: skirting('#3C8C82', '#1E7470'),
  white: skirting('#FFFDF4', '#D8C9AC'),
  plum: skirting('#7D74A8', '#4A4270'),
  /** Under the tin in the works. */
  steel: skirting('#4997AF', '#2E788F'),
  tealPanels: panelling('teal'),
  winePanels: panelling('wine'),
  honeyPanels: panelling('honey'),
  creamPanels: panelling('cream'),
  navyPanels: panelling('navy'),
  coralTiles: tiledFoot(CORAL),
  tealTiles: tiledFoot('#2B9C8F'),
} as const satisfies Record<string, Foot>
