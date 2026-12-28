import type { Brush } from '../paint'
import { writeMiddle } from '../kit/letters'
import { asEvergreen, plantedNow } from '../kit/months'
import { box, CORAL, outlined, picture, PLUM, shade, YELLOW } from '../paint'

/** Small things you are given: a sign for your stall, a card with one word on it, and a row of maize. */

/** Olwen’s own lettering, in real gold, which is yellow. Every capital is a different size of shout. 76 by 17. */
export function paintStallSign() {
  return picture(76, 17, (brush) => {
    outlined(brush, YELLOW, 0, 0, 76, 17)
    outlined(brush, '#33456E', 2, 2, 72, 13)
    box(brush, '#4F6FA8', 3, 3, 70, 1)
    writeMiddle(brush, 'THINGS!', 2, 6, 72, '#FFE08A')
    for (const x of [8, 64]) {
      box(brush, CORAL, x, 6, 4, 4)
      box(brush, '#FFE08A', x + 1, 7, 2, 2)
    }
  })
}

/** Propped on the seat with the good spring in it. */
export function paintTakenCard() {
  return picture(30, 11, (brush) => {
    outlined(brush, '#FFF3DC', 0, 0, 30, 10)
    box(brush, '#D8C9AC', 1, 8, 28, 1)
    writeMiddle(brush, 'TAKEN', 0, 3, 30, PLUM)
  })
}

export const MAIZE = { width: 50, height: 46 } as const
/** Six plants, from the back to the front: how far along, how far forward, and how tall. */
const PLANTS = [[5, 0, 41], [21, 1, 39], [37, 0, 42], [12, 4, 38], [29, 5, 41], [43, 4, 37]] as const
const GROWING = { stem: '#48B06E', leaf: '#5FC07A', edge: '#2F8A57', top: '#F0D58A', husk: '#9BDB9A' }
const DRY = { stem: '#C99A5B', leaf: '#E2BE78', edge: '#A2784A', top: '#F0DDB0', husk: '#F0DDB0' }

/** One leaf, up and out and over. `way` is 1 for the right and -1 for the left. */
function blade(brush: Brush, { leaf, edge }: typeof GROWING, x: number, y: number, way: 1 | -1) {
  for (const [out, up, wide] of [[1, 1, 2], [3, 2, 2], [5, 2, 2], [6, 0, 1]] as const) {
    const left = way === 1 ? x + out : x - out - wide + 1
    box(brush, edge, left, y - up + 1, wide, 1)
    box(brush, leaf, left, y - up, wide, 1)
  }
}

function plant(brush: Brush, colours: typeof GROWING, x: number, feet: number, tall: number) {
  const top = feet - tall
  box(brush, PLUM, x - 1, top + 3, 4, tall - 3)
  box(brush, colours.stem, x, top + 3, 2, tall - 3)
  for (const [across, up] of [[-2, 0], [0, -2], [2, 0], [0, 1]] as const)
    box(brush, colours.top, x + across, top + 2 + up, 1, 3)
  for (let up = 0; up * 6 < tall - 12; up++)
    blade(brush, colours, x + (up % 2), top + 9 + up * 6, up % 2 === 0 ? 1 : -1)
  // One each, and two on nobody’s, whatever Fitz says.
  if (tall > 20) {
    outlined(brush, YELLOW, x + 1, top + 15, 5, 8)
    box(brush, '#C98622', x + 4, top + 17, 1, 5)
    box(brush, colours.husk, x + 2, top + 20, 3, 2)
  }
}

/** A jam jar, upside down, with two leaves keeping warm in it. 10 by 12. */
function jar(brush: Brush, x: number, feet: number) {
  shade(brush, x, feet - 1, 11, 3, 0.3)
  outlined(brush, '#CFE6EE', x, feet - 12, 10, 12)
  asEvergreen(() => {
    box(brush, GROWING.stem, x + 4, feet - 6, 2, 5)
    box(brush, GROWING.leaf, x + 2, feet - 8, 3, 2)
    box(brush, GROWING.husk, x + 6, feet - 9, 2, 2)
  })
  box(brush, '#FFFFFF', x + 2, feet - 10, 1, 6)
  box(brush, '#94633E', x + 1, feet - 2, 8, 1)
}

/** Fitz’s maize: under jam jars for the winter, then knee high, over your head, and the colour of toast. 50 by 46. */
export function paintMaize() {
  const state = plantedNow('maize')
  return picture(MAIZE.width, MAIZE.height, (brush) => {
    if (state === 'bare') {
      PLANTS.forEach(([x, forward]) => jar(brush, x - 4, 40 + forward))
      return
    }
    shade(brush, 1, 42, 48, 4, 0.3)
    const colours = state === 'over' ? DRY : GROWING
    const isSmall = state === 'coming'
    asEvergreen(() => PLANTS.forEach(([x, forward, tall]) => plant(brush, colours, x, 40 + forward, isSmall ? Math.round(tall * 0.42) : tall)))
  })
}
