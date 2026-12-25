import type { Look } from './looks'
import { box, courses, PLUM, scatter } from '../paint'
import { within } from './shapes'

/** What you walk on indoors. Each of these gives you a look to hand to `roomShell`. Any size, no seams, no outlines. */

/** Floorboards going across, 8 deep, with their ends in different places. Your bedroom's, or any other wood. */
export function boards(colours: readonly [string, string] = ['#D39660', '#C98B56'], gap = '#B27843', deep = 8): Look {
  return (brush, x, y, width, height) => within(brush, x, y, width, height, () => {
    for (let row = 0; row * deep < height; row++) {
      const top = y + row * deep
      box(brush, colours[row % 2]!, x, top, width, deep - 1)
      box(brush, gap, x, top + deep - 1, width, 1)
      for (let end = Math.floor(scatter(row, 3) * 34); end < width; end += 22 + Math.floor(scatter(end + 10, row) * 26))
        box(brush, gap, x + end, top, 1, deep - 1)
    }
  })
}

/** Squares in two tones, 16 each: your shop, or lino. With `fleck`, it is lino, marbled so no two squares match. */
export function checked(light: string, dark: string, { size = 16, fleck }: { size?: number, fleck?: string } = {}): Look {
  return (brush, x, y, width, height) => within(brush, x, y, width, height, () => {
    for (let row = 0; row * size < height; row++) {
      for (let column = 0; column * size < width; column++) {
        box(brush, (row + column) % 2 === 0 ? light : dark, x + column * size, y + row * size, size, size)
        for (const vein of fleck ? [0, 1, 2] : [])
          box(brush, fleck!, x + column * size + 2 + Math.floor(scatter(column, row, vein) * 10), y + row * size + 2 + Math.floor(scatter(column, row, vein + 9) * 12), 2 + vein % 2, 1)
      }
    }
  })
}

/** Little square tiles, 8 each, with grout between and a coloured one now and then. For the bathroom. */
export function smallTiles(tile = '#EDF1EA', grout = '#D0DAD4', accent = '#BADDD7'): Look {
  return (brush, x, y, width, height) => within(brush, x, y, width, height, () => {
    box(brush, grout, x, y, width, height)
    for (let row = 0; row * 8 < height; row++) {
      for (let column = 0; column * 8 < width; column++) {
        const isAccent = row % 2 === 0 && column % 2 === 0
        box(brush, isAccent ? accent : scatter(column, row, 6) > 0.8 ? '#F8FAF3' : tile, x + column * 8, y + row * 8, 7, 7)
      }
    }
  })
}

/** Stone flags, 22 by 16, as in the kitchen. Cooler colours do for the observatory. */
export function flags(gap = '#B9A98F', colours: readonly string[] = ['#D8C9AC', '#D2C2A4', '#DDCFB4'], crumb = '#C4B496'): Look {
  return (brush, x, y, width, height) => {
    courses(brush, { x, y, width, height }, { width: 22, height: 16 }, gap, colours, 11)
    for (let spot = 0; spot < width * height / 330; spot++)
      box(brush, crumb, x + 2 + Math.floor(scatter(spot, 4) * (width - 6)), y + 4 + Math.floor(scatter(spot, 5) * (height - 8)), 2, 1)
  }
}

/** Carpet: one colour, with a pile you can just see. */
export function carpet(colour = '#A8506A', light = '#B65E77', dark = '#984560'): Look {
  return (brush, x, y, width, height) => within(brush, x, y, width, height, () => {
    box(brush, colour, x, y, width, height)
    for (let tuft = 0; tuft < width * height / 22; tuft++)
      box(brush, tuft % 2 === 0 ? light : dark, x + Math.floor(scatter(tuft, 21) * width), y + Math.floor(scatter(tuft, 22) * height), 1, 2)
  })
}

/** An arcade's carpet: dark, with stars, squiggles and bits of nonsense all over it. */
export function loudCarpet(colour = '#3E3370'): Look {
  const bits = ['#E8604E', '#F2B53A', '#48BDAA', '#8FA3E8', '#F093B4']
  return (brush, x, y, width, height) => within(brush, x, y, width, height, () => {
    carpet(colour, '#483C7D', '#362C64')(brush, x, y, width, height)
    for (let row = 0; row * 12 < height; row++) {
      for (let column = 0; column * 12 < width; column++) {
        const left = x + column * 12 + Math.floor(scatter(column, row, 31) * 7)
        const top = y + row * 12 + Math.floor(scatter(column, row, 32) * 7)
        const bit = bits[Math.floor(scatter(column, row, 33) * bits.length)]!
        const shape = Math.floor(scatter(column, row, 34) * 4)
        // A star, a squiggle, a ring or a dash.
        const parts = [
          [[1, 0, 1, 3], [0, 1, 3, 1]],
          [[0, 0, 2, 1], [2, 1, 2, 1], [4, 0, 1, 1]],
          [[1, 0, 2, 1], [0, 1, 1, 2], [3, 1, 1, 2], [1, 3, 2, 1]],
          [[0, 1, 1, 1], [1, 0, 1, 1]],
        ][shape]!
        for (const [partX, partY, wide, tall] of parts)
          box(brush, bit, left + partX!, top + partY!, wide!, tall!)
      }
    }
  })
}

/** Concrete in big squares, as in the works. */
export function concrete(light = '#B6B9CF', dark = '#ADAFC7', joint = '#9EA3B9'): Look {
  return (brush, x, y, width, height) => within(brush, x, y, width, height, () => {
    for (let row = 0; row * 16 < height; row++) {
      for (let column = 0; column * 16 < width; column++)
        box(brush, (row + column) % 2 === 0 ? light : dark, x + column * 16, y + row * 16, 16, 16)
      box(brush, joint, x, y + row * 16 + 15, width, 1)
    }
    for (let spot = 0; spot < width * height / 420; spot++) {
      const isPale = spot % 3 === 0
      box(brush, isPale ? '#C2C5D8' : joint, x + 2 + Math.floor(scatter(spot, 41) * (width - 6)), y + 2 + Math.floor(scatter(spot, 42) * (height - 6)), isPale ? 3 : 2, 1)
    }
  })
}

/** Yellow lines on the works' floor: `width` or `height` of 3 makes a line. */
export const LINE_PAINT = '#E6AC3A'

/** Wide old planks, 12 deep, nailed at the ends. The chandlery and the pattern room. */
export function planks(colours: readonly string[] = ['#A9805C', '#A17855', '#B08864'], gap = '#7E5A40', nail = '#6A4A36'): Look {
  return (brush, x, y, width, height) => within(brush, x, y, width, height, () => {
    for (let row = 0; row * 12 < height; row++) {
      const top = y + row * 12
      let from = -Math.floor(scatter(row, 51) * 40)
      for (let plank = 0; from < width; plank++) {
        const long = 44 + Math.floor(scatter(plank, row, 52) * 36)
        box(brush, colours[Math.floor(scatter(plank, row, 53) * colours.length)]!, x + from, top, long, 11)
        box(brush, gap, x + from + long - 1, top, 1, 11)
        for (const end of [from + 2, from + long - 4]) {
          box(brush, nail, x + end, top + 2, 1, 1)
          box(brush, nail, x + end, top + 8, 1, 1)
        }
        from += long
      }
      box(brush, gap, x, top + 11, width, 1)
    }
  })
}

/** Narrow slats going across, with the dirt between them. The floor of a tram. */
export function slats(colour = '#B98A58', gap = '#9A7044'): Look {
  return (brush, x, y, width, height) => within(brush, x, y, width, height, () => {
    box(brush, colour, x, y, width, height)
    for (let row = 0; row * 5 < height; row++) {
      box(brush, gap, x, y + row * 5 + 4, width, 1)
      for (let wornAt = Math.floor(scatter(row, 61) * 40); wornAt < width; wornAt += 30 + Math.floor(scatter(wornAt, row, 62) * 60))
        box(brush, '#C79A68', x + wornAt, y + row * 5, 8 + Math.floor(scatter(wornAt, row, 63) * 14), 1)
    }
  })
}

/** Iron grating you can see down through: the lighthouse, and the walkway round the dome. */
export function grating(bar = '#8D95AE', light = '#A6AEC4', hole = '#666B88'): Look {
  return (brush, x, y, width, height) => within(brush, x, y, width, height, () => {
    box(brush, bar, x, y, width, height)
    for (let row = 0; row * 6 < height; row++) {
      box(brush, light, x, y + row * 6, width, 1)
      for (let column = 0; column * 8 < width; column++)
        box(brush, hole, x + column * 8 + 2, y + row * 6 + 2, 5, 3)
    }
    // Each panel is bolted down, 48 wide.
    for (let panel = 0; panel < width; panel += 48) {
      box(brush, light, x + panel, y, 1, height)
      for (let bolt = 3; bolt < height; bolt += 18)
        box(brush, PLUM, x + panel, y + bolt, 1, 1)
    }
  })
}

/** Floors ready made. */
export const FLOORS = {
  /** Your bedroom. */
  boards: boards(),
  paleBoards: boards(['#E3BE8A', '#DAB27C'], '#C09860'),
  darkBoards: boards(['#9A6748', '#905E41'], '#744830'),
  /** Your shop. */
  shopTiles: checked('#F6EAD2', '#E9D9BC'),
  /** The café. */
  teaLino: checked('#F3E5CC', '#E2A58E', { fleck: '#EDD2B6' }),
  greenLino: checked('#CFE0C8', '#A9C8AE', { fleck: '#BCD4BB' }),
  /** The post office. */
  blueLino: checked('#D5DEE4', '#A9BECE', { fleck: '#C0CEDA' }),
  bathTiles: smallTiles(),
  /** The kitchen. */
  flags: flags(),
  coldFlags: flags('#9C94A6', ['#BDB5C2', '#B6ADBC', '#C5BDC9'], '#A79FB0'),
  redCarpet: carpet('#B4574F', '#C0655B', '#A44C46'),
  plumCarpet: carpet('#77608F', '#836C9B', '#6A5482'),
  greenCarpet: carpet('#6C8F6B', '#789B76', '#5F815F'),
  arcade: loudCarpet(),
  concrete: concrete(),
  /** The garage: warmer, and a bit oily. */
  garage: concrete('#C6BFB4', '#BEB6AA', '#A9A195'),
  planks: planks(),
  greyPlanks: planks(['#A8A3A0', '#A09A98', '#B0ABA6'], '#7D7779', '#6A6468'),
  slats: slats(),
  grating: grating(),
} as const satisfies Record<string, Look>
