import type { Brush } from '../paint'
import { box, CORAL, outlined, picture, PLUM, scatter, shade, stamp } from '../paint'
import { line, oval, pick, roundThing, sprinkle, within } from './shapes'

/** Trees, bushes, hedges, flowers and rocks. `paintX` is a sprite with its feet on the bottom row. The rest go straight on the ground. */

interface Leaves {
  face: string
  light: string
  shine: string
  dark: string
}

export const LEAVES = {
  /** The garden’s. */
  green: { face: '#2F8A57', light: '#48B06E', shine: '#7FD48E', dark: '#1F6B45' },
  /** Fruit trees, and anything the sun has been at. */
  lime: { face: '#5B9A3F', light: '#7FBB55', shine: '#B4E07F', dark: '#3F732E' },
  /** Pines, and whatever faces the sea. */
  blue: { face: '#2C7A60', light: '#419B78', shine: '#80CDA6', dark: '#1D5646' },
} satisfies Record<string, Leaves>

export type LeafColour = keyof typeof LEAVES

/** The garden’s round tree, 34 by 45, its shadow included. */
export function tree(brush: Brush, x: number, y: number, leaves: LeafColour = 'green') {
  const { face, light, shine, dark } = LEAVES[leaves]
  shade(brush, x - 1, y + 38, 34, 6, 0.3)
  outlined(brush, '#7A4A33', x + 13, y + 28, 9, 17)
  box(brush, '#5B3426', x + 18, y + 29, 3, 15)
  // Round, in steps.
  for (const [inX, inY] of [[8, 0], [5, 2], [3, 5], [1, 9], [0, 12]] as const)
    outlined(brush, face, x + inX, y + inY, 34 - inX * 2, 33 - inY * 2 + (inX === 0 ? 2 : 0))
  for (const [inX, inY] of [[9, 1], [6, 3], [4, 6], [2, 10], [1, 13]] as const)
    box(brush, face, x + inX, y + inY, 34 - inX * 2, 33 - inY * 2)
  box(brush, light, x + 9, y + 1, 16, 21)
  box(brush, light, x + 5, y + 6, 21, 16)
  box(brush, dark, x + 8, y + 24, 20, 4)
  box(brush, dark, x + 25, y + 14, 5, 9)
  box(brush, shine, x + 10, y + 6, 6, 3)
  box(brush, shine, x + 19, y + 11, 5, 2)
  box(brush, shine, x + 7, y + 14, 4, 2)
}

/** Clumps of leaves run together, lit from the top left. Each clump is x, y, width, height. */
function foliage(brush: Brush, clumps: readonly (readonly [number, number, number, number])[], { face, light, shine, dark }: Leaves, salt = 0) {
  for (const [x, y, width, height] of clumps)
    oval(brush, PLUM, x - 1, y - 1, width + 2, height + 2)
  for (const [x, y, width, height] of clumps)
    oval(brush, dark, x, y, width, height)
  for (const [x, y, width, height] of clumps)
    oval(brush, face, x, y, width - 1, height - 3)
  for (const [x, y, width, height] of clumps)
    oval(brush, light, x + 1, y + 1, Math.round(width * 0.7), Math.round(height * 0.52))
  for (const [index, [x, y, width, height]] of clumps.entries()) {
    for (let leaf = 0; leaf < Math.ceil(width / 8); leaf++)
      box(brush, shine, x + 3 + Math.floor(scatter(index, leaf, salt + 201) * width * 0.45), y + 2 + Math.floor(scatter(index, leaf, salt + 202) * height * 0.34), 3, leaf % 2 === 0 ? 2 : 1)
  }
}

function trunk(brush: Brush, x: number, y: number, width: number, height: number) {
  outlined(brush, '#7A4A33', x, y, width, height)
  box(brush, '#9C6242', x + 1, y + 1, 1, height - 2)
  box(brush, '#5B3426', x + width - 3, y + 1, 2, height - 2)
}

/** The garden’s tree as a sprite: 36 by 46. */
export const paintTree = (leaves: LeafColour = 'green') => picture(36, 46, brush => tree(brush, 1, 1, leaves))

/** Low and wide, with something on it: 44 by 44. */
export function paintFruitTree(fruit: 'apples' | 'blossom' | 'none' = 'apples', leaves: LeafColour = 'lime') {
  return picture(44, 44, (brush) => {
    shade(brush, 5, 38, 36, 6, 0.3)
    trunk(brush, 18, 26, 8, 18)
    line(brush, PLUM, 17, 30, 12, 25, 2)
    line(brush, PLUM, 26, 31, 31, 26, 2)
    foliage(brush, [[12, 2, 20, 16], [2, 9, 20, 17], [22, 9, 20, 17], [10, 13, 24, 17]], LEAVES[leaves])
    if (fruit === 'none')
      return
    for (const [x, y] of [[9, 14], [18, 7], [28, 12], [15, 20], [35, 17], [25, 23], [6, 20], [33, 23]] as const) {
      box(brush, fruit === 'apples' ? CORAL : '#FFE3EC', x, y, 3, 3)
      box(brush, fruit === 'apples' ? '#FF9A86' : '#FFFFFF', x, y, 1, 1)
      box(brush, fruit === 'apples' ? '#B23F3A' : '#F0A9BE', x + 1, y + 2, 2, 1)
    }
  })
}

/** Tall and dark, in tiers, for the hill and behind the harbour: 32 by 56. */
export function paintPine(leaves: LeafColour = 'blue') {
  const { face, light, shine, dark } = LEAVES[leaves]
  return picture(32, 56, (brush) => {
    shade(brush, 3, 50, 28, 6, 0.3)
    trunk(brush, 13, 42, 7, 14)
    for (const [top, tall, wide] of [[27, 19, 30], [14, 19, 24], [1, 18, 16]] as const) {
      for (let row = 0; row < tall; row++) {
        const half = Math.round(2 + (wide / 2 - 2) * row / (tall - 1))
        // Branches stick out a little further every fourth row.
        const reach = half + (row % 4 === 3 ? 1 : 0)
        const y = top + row
        box(brush, PLUM, 16 - reach, y, reach * 2, 1)
        if (row === 0 || row === tall - 1)
          continue
        box(brush, row > tall - 5 ? dark : face, 17 - reach, y, reach * 2 - 2, 1)
        if (row < tall - 4)
          box(brush, light, 17 - reach, y, Math.ceil(reach * 0.9), 1)
        if (row % 4 === 1 && half > 4 && row < tall - 4)
          box(brush, shine, 19 - half, y, 2, 1)
      }
    }
  })
}

const BLOSSOM = { none: [], pink: ['#F08FA8', '#FFC7D3'], yellow: ['#F2B53A', '#FFE08A'], white: ['#FFFFFF', '#E8DDF4'], blue: ['#8FA3E8', '#C7D2FA'] }

/** A bush, 24 by 19, with flowers on it or without. */
export function paintBush(flowers: keyof typeof BLOSSOM = 'none', leaves: LeafColour = 'green') {
  return picture(24, 19, (brush) => {
    shade(brush, 0, 15, 24, 4, 0.3)
    foliage(brush, [[1, 7, 22, 11], [11, 3, 11, 11], [3, 1, 13, 13]], LEAVES[leaves], 3)
    if (flowers === 'none')
      return
    for (const [index, [x, y]] of ([[7, 3], [12, 5], [3, 9], [9, 10], [16, 6], [19, 10], [5, 13], [14, 12]] as const).entries())
      box(brush, BLOSSOM[flowers][index % 2]!, x, y, 2, 2)
  })
}

/** One piece of the garden’s hedge, 18 by 18, or 20 for the last. Put them 16 apart, down or across, the far ones first, and they join. */
export function hedge(brush: Brush, x: number, y: number, isLast: boolean) {
  outlined(brush, '#2F8A57', x, y, 18, isLast ? 20 : 18)
  box(brush, '#48B06E', x + 2, y + 3, 14, 7)
  box(brush, '#7FD48E', x + 4, y + 3, 3, 2)
  box(brush, '#7FD48E', x + 11, y + 5, 3, 1)
  box(brush, '#1F6B45', x + 3, y + 14, 3, 2)
  if (isLast)
    box(brush, '#1F6B45', x + 1, y + 16, 16, 3)
}

/** A long hedge across, 20 tall, in clipped blocks 16 wide. Make the width a multiple of 16 and two more. */
export function paintHedge(width: number) {
  return picture(width, 20, (brush) => {
    for (let x = 0; x + 18 <= width; x += 16)
      hedge(brush, x, 0, true)
  })
}

/** A hedge going away from you, 18 wide. Make the height a multiple of 16 and four more. Behind or in front of it, not through it. */
export function paintHedgeDown(height: number) {
  return picture(18, height, (brush) => {
    for (let y = 0; y + 20 <= height; y += 16)
      hedge(brush, 0, y, y + 36 > height)
  })
}

/** The garden’s wild flowers in threes, here and there over a box of grass. */
export function flowers(brush: Brush, x: number, y: number, width: number, height: number) {
  within(brush, x, y, width, height, () => sprinkle(x, y, width, height, { every: 32, chance: 0.8, salt: 211 }, (left, top, roll) => {
    const isTurned = roll < 0.5
    box(brush, '#FFFFFF', left + (isTurned ? 9 : 0), top + 2, 2, 2)
    box(brush, '#FFE08A', left + 5, top + 5, 2, 2)
    box(brush, CORAL, left + (isTurned ? 0 : 9), top, 2, 2)
  }))
}

const BEDS = {
  mixed: [CORAL, '#FFE08A', '#FFFFFF', '#8FA3E8'],
  warm: [CORAL, '#F2B53A', '#FFE08A'],
  cool: ['#8FA3E8', '#FFFFFF', '#CBB4F0'],
}

/** A border thick with flowers, 11 tall, any width. For under a window or along a path. */
export function flowerBed(brush: Brush, x: number, y: number, width: number, colours: keyof typeof BEDS = 'mixed') {
  box(brush, '#7A4F30', x, y + 8, width, 3)
  box(brush, '#5F3B23', x, y + 10, width, 1)
  within(brush, x, y, width, 11, () => {
    for (let plant = 0; plant * 4 < width; plant++) {
      const top = y + 2 + Math.floor(scatter(plant, x, 213) * 4)
      box(brush, '#2F8A57', x + plant * 4, top + 1, 4, y + 9 - top)
      box(brush, '#48B06E', x + plant * 4 + (plant % 2), top + 2, 2, 3)
      box(brush, pick(BEDS[colours], plant, x, 215), x + plant * 4 + 1, top - 1, 3, 3)
      box(brush, 'rgba(32, 18, 58, 0.18)', x + plant * 4 + 1, top + 1, 3, 1)
      if (plant % 3 === 1)
        box(brush, pick(BEDS[colours], plant, x, 216), x + plant * 4, y + 6, 2, 2)
    }
  })
}

/** Each blade: where it stands, how far its tip is to the side, how tall, and whether it is one of the light ones in front. */
const BLADES = [[4, -2, 15, false], [9, 1, 20, false], [15, 0, 17, false], [20, 2, 14, false], [2, -2, 9, true], [7, -1, 14, true], [12, 1, 15, true], [17, 2, 12, true], [22, 1, 8, true]] as const

/** Reeds at the water’s edge, 26 by 28, two frames: they lean with the wind. */
export function paintReeds(frame = 0) {
  return picture(26, 28, (brush) => {
    for (const [x, lean, tall] of BLADES)
      line(brush, PLUM, x - 1, 27, x - 1 + lean + frame, 26 - tall, 3)
    for (const [x, tall] of [[6, 25], [13, 28], [19, 22]] as const) {
      line(brush, PLUM, x, 27, x + frame, 34 - tall)
      outlined(brush, '#8A5A3C', x - 1 + frame, 28 - tall, 4, 9)
      box(brush, '#B98F5A', x + frame, 29 - tall, 1, 5)
    }
    for (const [x, lean, tall, isLight] of BLADES) {
      line(brush, isLight ? '#5B9A3F' : '#2F8A57', x, 27, x + lean + frame, 27 - tall)
      if (isLight)
        line(brush, '#A9D977', x, 20, x + lean + frame, 27 - tall)
    }
    box(brush, '#2F8A57', 1, 26, 23, 2)
  })
}

/** A sunflower, 13 by 38, three heights of it: 0 is as tall as the picture. */
export function paintSunflower(which = 0) {
  return picture(13, 38, (brush) => {
    const top = which * 5
    shade(brush, 2, 35, 10, 3)
    box(brush, PLUM, 5, top + 8, 4, 30 - top)
    box(brush, '#5B9A3F', 6, top + 8, 2, 29 - top)
    for (const [side, down] of [[0, 18], [7, 22]] as const) {
      outlined(brush, '#5B9A3F', side, Math.max(top + 12, down), 6, 5)
      box(brush, '#7FBB55', side + 1, Math.max(top + 12, down) + 1, 3, 1)
    }
    roundThing(brush, '#F2B53A', 0, top, 13, 13)
    for (const [x, y] of [[5, 1], [1, 5], [3, 2], [8, 2]] as const)
      box(brush, '#FFE08A', x, top + y, 2, 2)
    oval(brush, '#5B3426', 4, top + 4, 5, 5)
    box(brush, '#8A5A3C', 5, top + 5, 2, 1)
  })
}

const ROCKS = {
  small: { width: 12, height: 9, lumps: [[0, 1, 12, 8]] },
  big: { width: 26, height: 18, lumps: [[8, 0, 16, 16], [0, 6, 16, 12], [12, 7, 14, 11]] },
  flat: { width: 28, height: 11, lumps: [[0, 2, 18, 9], [10, 0, 18, 10]] },
} as const

/** Rocks: `small` 12 by 9, `big` 26 by 18, `flat` 28 by 11. Green about the foot if they stand in the sea. */
export function paintRock(size: keyof typeof ROCKS = 'small', isInSea = false) {
  const { width, height, lumps } = ROCKS[size]
  return picture(width, height, (brush) => {
    for (const [x, y, wide, tall] of lumps)
      oval(brush, PLUM, x, y, wide, tall)
    for (const [x, y, wide, tall] of lumps) {
      oval(brush, '#6B6785', x + 1, y + 1, wide - 2, tall - 2)
      oval(brush, '#8E8AA0', x + 1, y + 1, wide - 3, tall - 4)
      oval(brush, '#B4B0C4', x + 2, y + 1, Math.floor(wide * 0.55), Math.ceil(tall * 0.4))
      box(brush, '#6B6785', x + Math.floor(wide * 0.62), y + Math.floor(tall * 0.45), 2, 1)
    }
    if (isInSea) {
      box(brush, '#4A6E62', 3, height - 3, width - 6, 2)
      box(brush, '#5E8A72', 3, height - 3, Math.floor(width / 3), 1)
    }
  })
}

const POTTED = [
  '.....KKKKKK.',
  '...KKLSSLLK.',
  '..KLKLSSLLK.',
  '.KLSLLLLLLK.',
  'KLLLLFFLLLK.',
  'KLLLLFFFFFK.',
  '.KLLLDDFFK..',
  '..KFFDDFK...',
  '.KPPPPPPPK..',
  '.KPPPPPPPK..',
  '..KpppppK...',
  '..KpppppK...',
  '..KpppppK...',
  '..KdddddK...',
  '...KKKKK....',
]

/** A plant in a pot, 12 by 15, for a doorstep. */
export const paintPottedPlant = (leaves: LeafColour = 'green') => picture(12, 15, brush => stamp(brush, POTTED, { K: PLUM, F: LEAVES[leaves].face, L: LEAVES[leaves].light, S: LEAVES[leaves].shine, D: LEAVES[leaves].dark, P: '#E08055', p: '#C4603C', d: '#9A4527' }))
