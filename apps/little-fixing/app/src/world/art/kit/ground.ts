import type { Brush } from '../paint'
import { box, scatter } from '../paint'
import { isWindyNow } from './lean'
import { boards, pick, sprinkle, stones, within } from './shapes'

/** What you walk on, by the sea and in the fields. Each fills a box: (brush, x, y, width, height), any size, and two boxes side by side meet with no seam. */

/** Any ground that fills a box. */
export type Ground = (brush: Brush, x: number, y: number, width: number, height: number) => void

const GRASS = '#79C267'

/** The garden's grass. */
export const grass: Ground = (brush, x, y, width, height) => {
  within(brush, x, y, width, height, () => {
    box(brush, GRASS, x, y, width, height)
    sprinkle(x, y, width, height, { every: 11, chance: 0.9, salt: 11 }, (spotX, spotY, roll) => box(brush, roll < 0.3 ? '#93D67D' : roll < 0.65 ? '#5FA952' : '#68B358', spotX, spotY, roll * 10 % 1 < 0.5 ? 1 : 2, 1))
  })
}

/** Grass nobody has cut: the same green, in tufts. You can still walk on it. */
export const longGrass: Ground = (brush, x, y, width, height) => {
  within(brush, x, y, width, height, () => {
    box(brush, '#6DB85C', x, y, width, height)
    sprinkle(x, y, width, height, { every: 7, chance: 0.9, salt: 21 }, (tuftX, tuftY, roll) => tuft(brush, tuftX, tuftY, roll))
  })
}

/** 5 by 4: three blades and the dark at their feet. */
function tuft(brush: Brush, x: number, y: number, roll: number) {
  const blow = isWindyNow() ? 2 : 0
  box(brush, '#4F9A4A', x, y + 3, 5, 1)
  box(brush, '#5FA952', x + 1, y + 1, 1, 2)
  box(brush, '#93D67D', x + (roll < 0.5 ? 0 : 1) + blow, y, 1, 2)
  box(brush, '#93D67D', x + 3 + blow, y + 1, 1, 2)
  if (roll > 0.8)
    box(brush, '#B9E89F', x + 3, y, 1, 1)
}

/** The hill's: darker, in tussocks, with a bit of rock showing. */
export const hillTurf: Ground = (brush, x, y, width, height) => {
  within(brush, x, y, width, height, () => {
    box(brush, '#68B358', x, y, width, height)
    sprinkle(x, y, width, height, { every: 14, chance: 0.75, salt: 31 }, (spotX, spotY, roll) => {
      if (roll < 0.08) {
        box(brush, '#A9A5B8', spotX, spotY, 4, 2)
        box(brush, '#7E798F', spotX, spotY + 2, 4, 1)
      }
      else {
        const wide = 4 + Math.floor(roll * 5)
        box(brush, '#8ACB72', spotX + 1, spotY, wide - 2, 1)
        box(brush, '#549A4B', spotX, spotY + 1, wide, 1)
      }
    })
    sprinkle(x, y, width, height, { every: 11, chance: 0.6, salt: 35 }, (spotX, spotY, roll) => box(brush, roll < 0.5 ? '#79C267' : '#5FA952', spotX, spotY, 2, 1))
  })
}

/** The garden path: sandy bricks, 10 by 8, laid across. */
export const gardenPath: Ground = (brush, x, y, width, height) =>
  stones(brush, x, y, width, height, { width: 10, height: 8 }, { gap: '#CDB380', faces: ['#E8D3A6', '#E8D3A6', '#E8D3A6', '#EBDAB2', '#E4CD9B'] }, 41)

/** The allotments’ main path: long flat stones, 20 by 8. */
export const lanePath: Ground = (brush, x, y, width, height) =>
  stones(brush, x, y, width, height, { width: 20, height: 8 }, { gap: '#CDB380', faces: ['#E8D3A6', '#E8D3A6', '#EBDAB2', '#E4CD9B'] }, 43)

/** Flat stones of all sizes with the grass growing between them. Goes on top of whatever is there. */
export const flatStones: Ground = (brush, x, y, width, height) => {
  within(brush, x, y, width, height, () => {
    for (let row = Math.floor(y / 9); row * 9 < y + height; row++) {
      for (let cell = Math.floor(x / 14) - 1; cell * 14 < x + width; cell++) {
        const left = cell * 14 + Math.floor(scatter(cell, row, 45) * 4) + (row % 2 === 0 ? 0 : 6)
        const wide = 9 + Math.floor(scatter(cell, row, 46) * 4)
        const top = row * 9 + Math.floor(scatter(cell, row, 47) * 2)
        flatStone(brush, left, top, wide, 6 + Math.floor(scatter(cell, row, 48) * 2), pick(['#D9CFC0', '#CFC4B4', '#E2D8CA'], cell, row, 49))
      }
    }
  })
}

function flatStone(brush: Brush, x: number, y: number, width: number, height: number, colour: string) {
  box(brush, '#A59988', x + 1, y + 1, width - 2, height)
  box(brush, '#A59988', x, y + 2, width, height - 2)
  box(brush, colour, x + 1, y, width - 2, height)
  box(brush, colour, x, y + 1, width, height - 2)
  box(brush, '#EFE7DB', x + 1, y, width - 3, 1)
}

/** The beach. */
export const sand: Ground = (brush, x, y, width, height) => {
  within(brush, x, y, width, height, () => {
    box(brush, '#F3DDA6', x, y, width, height)
    sprinkle(x, y, width, height, { every: 9, chance: 0.8, salt: 51 }, (spotX, spotY, roll) => box(brush, roll < 0.4 ? '#E2C684' : '#FFF0C8', spotX, spotY, 2, 1))
    // Where the wind has been.
    sprinkle(x, y, width, height, { every: 34, chance: 0.6, salt: 55 }, (rippleX, rippleY, roll) => {
      box(brush, '#E6CC8C', rippleX, rippleY, 9 + Math.floor(roll * 8), 1)
      box(brush, '#FFF0C8', rippleX + 1, rippleY + 1, 8 + Math.floor(roll * 7), 1)
      box(brush, '#E6CC8C', rippleX + 5, rippleY + 3, 7 + Math.floor(roll * 6), 1)
    })
    sprinkle(x, y, width, height, { every: 47, chance: 0.7, salt: 59 }, (shellX, shellY, roll) => {
      box(brush, roll < 0.5 ? '#FFFFFF' : '#F0A98E', shellX, shellY, 2, 1)
      box(brush, roll < 0.5 ? '#D8C9AC' : '#C97F68', shellX, shellY + 1, 2, 1)
    })
  })
}

/** Dug earth. Give it a light top edge by painting it last, after what is round it. */
export const soil: Ground = (brush, x, y, width, height) => {
  within(brush, x, y, width, height, () => {
    box(brush, '#7A4F30', x, y, width, height)
    sprinkle(x, y, width, height, { every: 6, chance: 0.6, salt: 61 }, (spotX, spotY, roll) => box(brush, roll < 0.35 ? '#94633E' : '#694226', spotX, spotY, roll < 0.7 ? 2 : 1, 1))
    box(brush, '#94633E', x, y, width, 2)
  })
}

/** Rows ready for planting, 8 pixels from one to the next. */
export const furrows: Ground = (brush, x, y, width, height) => {
  within(brush, x, y, width, height, () => {
    box(brush, '#7A4F30', x, y, width, height)
    for (let row = Math.floor(y / 8); row * 8 < y + height; row++) {
      for (let across = Math.floor(x / 5); across * 5 < x + width; across++) {
        const wobble = Math.floor(scatter(across, row, 65) * 2)
        box(brush, '#94633E', across * 5, row * 8 + wobble, 5, 2)
        box(brush, '#5F3B23', across * 5, row * 8 + 5 + wobble, 5, 2)
      }
    }
    sprinkle(x, y, width, height, { every: 13, chance: 0.6, salt: 67 }, (spotX, spotY) => box(brush, '#A97750', spotX, spotY, 1, 1))
  })
}

/** A bed with boards round it. The boards are 3 pixels, inside the size you give. */
export const raisedBed: Ground = (brush, x, y, width, height) => {
  box(brush, 'rgba(32, 18, 58, 0.24)', x, y + height, width, 2)
  box(brush, '#A2784A', x, y, width, height)
  box(brush, '#C99A5B', x, y, width, 1)
  box(brush, '#8A633A', x, y + height - 3, width, 3)
  box(brush, '#C99A5B', x + 1, y + height - 4, width - 2, 1)
  soil(brush, x + 3, y + 3, width - 6, height - 7)
  box(brush, '#5F3B23', x + 3, y + 3, width - 6, 2)
}

/** Small warm stones, for a drive or a yard. */
export const gravel: Ground = (brush, x, y, width, height) => {
  within(brush, x, y, width, height, () => {
    box(brush, '#D2C5AC', x, y, width, height)
    sprinkle(x, y, width, height, { every: 4, chance: 0.6, salt: 71 }, (spotX, spotY, roll) => box(brush, roll < 0.45 ? '#DED2BC' : '#C2B498', spotX, spotY, roll * 10 % 1 < 0.5 ? 1 : 2, 1))
    sprinkle(x, y, width, height, { every: 11, chance: 0.7, salt: 75 }, (spotX, spotY, roll) => {
      box(brush, '#A89880', spotX, spotY + 1, 2, 1)
      box(brush, roll < 0.6 ? '#EBE1CF' : '#BDB6BE', spotX, spotY, 2, 1)
    })
  })
}

/** The pier: boards 8 deep of all lengths. */
export const planks: Ground = (brush, x, y, width, height) =>
  boards(brush, x, y, width, height, { tall: 8, about: 46, gap: '#8D5D39', faces: ['#CA9363', '#BE8759'], nail: '#A8764A' }, 81)

/** The pier further out, where the sea shows through between the boards. */
export const planksOverSea: Ground = (brush, x, y, width, height) => {
  planks(brush, x, y, width, height)
  within(brush, x, y, width, height, () => {
    for (let row = Math.floor(y / 8); row * 8 < y + height; row++) {
      for (let cell = Math.floor(x / 26) - 1; cell * 26 < x + width; cell++) {
        const roll = scatter(cell, row, 83)
        const left = cell * 26 + Math.floor(scatter(cell, row, 84) * 14)
        box(brush, '#5E3C28', left - 1, row * 8 + 7, 14 + Math.floor(roll * 6), 1)
        if (roll < 0.55) {
          box(brush, '#2F6E8E', left, row * 8 + 7, 12 + Math.floor(roll * 6), 1)
          box(brush, '#8CC6E2', left + 3 + Math.floor(roll * 8), row * 8 + 7, 2, 1)
        }
      }
    }
  })
}
