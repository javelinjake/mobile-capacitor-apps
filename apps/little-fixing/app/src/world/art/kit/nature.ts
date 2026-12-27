import type { Brush } from '../paint'
import { box, CORAL, outlined, picture, PLUM, scatter, shade, stamp } from '../paint'
import { inTheWind, rooted } from './lean'
import { asEvergreen, bedNow, bushFlowersNow, dressNow, plantedNow, SNOW, snowNow, treesNow, wildFlowersNow } from './months'
import { line, oval, pick, roundThing, sprinkle, within } from './shapes'
import { snowAlong, snowOnCrown } from './snow'
import { blossom, branches, fallenLeaves, isInLeaf, thinned } from './trees'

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
  return rooted(brush, x - 1, y - 1, 38, 48, (own, left, top) => upright(own, left + 1, top + 1, leaves))
}

function upright(brush: Brush, x: number, y: number, leaves: LeafColour) {
  const { face, light, shine, dark } = LEAVES[leaves]
  shade(brush, x - 1, y + 38, 34, 6, 0.3)
  outlined(brush, '#7A4A33', x + 13, y + 28, 9, 17)
  box(brush, '#5B3426', x + 18, y + 29, 3, 15)
  // The dark ones keep their leaves.
  if (leaves !== 'blue')
    fallenLeaves(brush, x + 17, y + 43, 24)
  if (leaves !== 'blue' && !isInLeaf())
    return branches(brush, x, y)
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
  if (leaves !== 'blue' && treesNow() === 'thin')
    thinned(brush, x, y, dark)
  if (leaves !== 'blue' && treesNow() === 'blossom')
    blossom(brush, x + 1, y + 1, 32, 28, leaves === 'lime')
  snowOnCrown(brush, x, y, 34, 34)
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
    if (!isInLeaf())
      return branches(brush, 5, -1)
    foliage(brush, [[12, 2, 20, 16], [2, 9, 20, 17], [22, 9, 20, 17], [10, 13, 24, 17]], LEAVES[leaves])
    if (treesNow() === 'blossom')
      blossom(brush, 3, 2, 38, 28, true)
    if (fruit === 'none' || !hasFruitNow())
      return
    for (const [x, y] of [[9, 14], [18, 7], [28, 12], [15, 20], [35, 17], [25, 23], [6, 20], [33, 23]] as const) {
      box(brush, fruit === 'apples' ? CORAL : '#FFE3EC', x, y, 3, 3)
      box(brush, fruit === 'apples' ? '#FF9A86' : '#FFFFFF', x, y, 1, 1)
      box(brush, fruit === 'apples' ? '#B23F3A' : '#F0A9BE', x + 1, y + 2, 2, 1)
    }
  })
}

/** They are on the tree in May because that is when it was drawn, and nobody has liked to say. */
function hasFruitNow() {
  return ['May', 'August', 'September', 'October'].includes(dressNow().month)
}

/** Tall and dark, in tiers, for the hill and behind the harbour: 32 by 56. */
export function paintPine(leaves: LeafColour = 'blue') {
  return inTheWind(asEvergreen(() => pine(leaves)))
}

function pine(leaves: LeafColour) {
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
      snowOnTier(brush, top, tall, wide)
    }
  })
}

/** Each tier of a pine holds some, on the slope that faces you. */
function snowOnTier(brush: Brush, top: number, tall: number, wide: number) {
  const lying = snowNow()
  for (let row = 1; row < tall * lying * 0.34; row++) {
    const reach = Math.round(2 + (wide / 2 - 2) * row / (tall - 1))
    box(brush, SNOW.face, 17 - reach, top + row, reach * 2 - 2, 1)
    box(brush, SNOW.top, 17 - reach, top + row, reach, 1)
  }
  if (lying > 0)
    snowAlong(brush, 18 - Math.round(wide / 2), top + tall - 5, 7, 1)
}

const BLOSSOM = { none: [], pink: ['#F08FA8', '#FFC7D3'], yellow: ['#F2B53A', '#FFE08A'], white: ['#FFFFFF', '#E8DDF4'], blue: ['#8FA3E8', '#C7D2FA'] }

/** A bush, 24 by 19, with flowers on it or without. */
export function paintBush(flowers: keyof typeof BLOSSOM = 'none', leaves: LeafColour = 'green') {
  return picture(24, 19, (brush) => {
    shade(brush, 0, 15, 24, 4, 0.3)
    asEvergreen(() => foliage(brush, [[1, 7, 22, 11], [11, 3, 11, 11], [3, 1, 13, 13]], LEAVES[leaves], 3))
    const colours = bushFlowersNow(BLOSSOM[flowers])
    for (const [index, [x, y]] of ([[7, 3], [12, 5], [3, 9], [9, 10], [16, 6], [19, 10], [5, 13], [14, 12]] as const).entries()) {
      if (colours.length > 0)
        box(brush, colours[index % 2]!, x, y, 2, 2)
    }
    snowOnCrown(brush, 2, 0, 20, 17)
  })
}

/** One piece of the garden’s hedge, 18 by 18, or 20 for the last. Put them 16 apart, down or across, the far ones first, and they join. */
export function hedge(brush: Brush, x: number, y: number, isLast: boolean) {
  asEvergreen(() => {
    outlined(brush, '#2F8A57', x, y, 18, isLast ? 20 : 18)
    box(brush, '#48B06E', x + 2, y + 3, 14, 7)
    box(brush, '#7FD48E', x + 4, y + 3, 3, 2)
    box(brush, '#7FD48E', x + 11, y + 5, 3, 1)
    box(brush, '#1F6B45', x + 3, y + 14, 3, 2)
    if (isLast)
      box(brush, '#1F6B45', x + 1, y + 16, 16, 3)
  })
  snowAlong(brush, x + 1, y + 1, 16, 3)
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
  const colours = wildFlowersNow()
  if (!colours)
    return
  const [first, second, third] = colours
  within(brush, x, y, width, height, () => sprinkle(x, y, width, height, { every: 32, chance: 0.8, salt: 211 }, (left, top, roll) => {
    const isTurned = roll < 0.5
    box(brush, first, left + (isTurned ? 9 : 0), top + 2, 2, 2)
    box(brush, second, left + 5, top + 5, 2, 2)
    box(brush, third, left + (isTurned ? 0 : 9), top, 2, 2)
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
  const out = bedNow(BEDS[colours])
  if (!out)
    return dugOver(brush, x, y, width)
  within(brush, x, y, width, 11, () => {
    for (let plant = 0; plant * 4 < width; plant++) {
      const top = y + 2 + Math.floor(scatter(plant, x, 213) * 4)
      box(brush, '#2F8A57', x + plant * 4, top + 1, 4, y + 9 - top)
      box(brush, '#48B06E', x + plant * 4 + (plant % 2), top + 2, 2, 3)
      box(brush, pick(out, plant, x, 215), x + plant * 4 + 1, top - 1, 3, 3)
      box(brush, 'rgba(32, 18, 58, 0.18)', x + plant * 4 + 1, top + 1, 3, 1)
      if (plant % 3 === 1)
        box(brush, pick(out, plant, x, 216), x + plant * 4, y + 6, 2, 2)
    }
  })
}

/** A bed with nothing out: the stalks somebody cut down, and whatever they left for the birds. */
function dugOver(brush: Brush, x: number, y: number, width: number) {
  box(brush, '#7A4F30', x, y + 5, width, 4)
  box(brush, '#94633E', x, y + 5, width, 1)
  for (let stalk = 0; stalk * 7 < width - 2; stalk++) {
    const tall = 2 + Math.floor(scatter(stalk, x, 218) * 4)
    box(brush, '#8A6B4A', x + 2 + stalk * 7, y + 5 - tall, 1, tall + 1)
  }
  snowAlong(brush, x, y + 6, width, 2)
}

/** Earth in the top of a tub, `width` by 6, for when nothing is out of it: a few crumbs, and what is left of last year’s stalks. */
export function bareEarth(brush: Brush, x: number, y: number, width: number) {
  oval(brush, PLUM, x, y, width, 6)
  oval(brush, '#7A4F30', x + 1, y + 1, width - 2, 4)
  for (let crumb = 0; crumb * 4 < width - 8; crumb++)
    box(brush, crumb % 2 === 0 ? '#94633E' : '#5F3B23', x + 4 + crumb * 4, y + 1 + crumb % 3, 2, 1)
  for (let stalk = 0; stalk * 8 < width - 10; stalk++)
    box(brush, '#8A6B4A', x + 5 + stalk * 8, y, 1, 3)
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

/** Where a sunflower was, or will be: a cane with a pot on the end, so that nobody loses an eye. In June there is something coming up it. */
function cane(brush: Brush, top: number) {
  shade(brush, 3, 35, 8, 3)
  box(brush, PLUM, 5, top + 6, 3, 32 - top)
  box(brush, '#C99A5B', 6, top + 6, 1, 31 - top)
  outlined(brush, '#C4603C', 4, top + 2, 5, 5)
  if (plantedNow('sunflowers') === 'coming') {
    halfGrown(brush, 12 + Math.round(top * 0.6))
  }
  else if (plantedNow('sunflowers') === 'over') {
    roundThing(brush, '#8A5A3C', 1, top + 3, 11, 10)
    oval(brush, '#5B3426', 4, top + 6, 5, 5)
  }
}

/** Part of the way up its cane, with a green bud on it that has just begun to show what is inside. */
function halfGrown(brush: Brush, top: number) {
  box(brush, PLUM, 4, top + 4, 4, 34 - top)
  box(brush, '#5B9A3F', 5, top + 4, 2, 33 - top)
  for (const [side, down] of [[0, 14], [7, 9]] as const) {
    outlined(brush, '#5B9A3F', side, Math.min(30, top + down), 6, 5)
    box(brush, '#7FBB55', side + 1, Math.min(30, top + down) + 1, 3, 1)
  }
  roundThing(brush, '#5B9A3F', 2, top, 8, 8)
  box(brush, '#7FBB55', 4, top + 2, 2, 2)
  box(brush, '#F2B53A', 5, top + 1, 2, 1)
}

/** A sunflower, 13 by 38, three heights of it: 0 is as tall as the picture. */
export function paintSunflower(which = 0) {
  return picture(13, 38, (brush) => {
    const top = which * 5
    if (plantedNow('sunflowers') !== 'out')
      return cane(brush, top)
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
