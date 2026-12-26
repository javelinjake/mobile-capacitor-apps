import type { Brush } from '../paint'
import { box, CORAL, PLUM, scatter } from '../paint'
import { dressNow, SNOW, snowNow, treesNow } from './months'
import { line, pick } from './shapes'

/** What a round tree is when it is not all leaves: bare, in bud, in blossom, or with half of it on the grass. */

/** Where a branch starts and stops, from the tree's top left. The thick ones first, and each side a little different. */
const BRANCHES = [
  [17, 30, 17, 14, 3],
  [17, 24, 9, 14, 2],
  [18, 22, 26, 12, 2],
  [17, 16, 13, 5, 1],
  [18, 15, 21, 4, 1],
  [9, 15, 4, 11, 1],
  [10, 14, 9, 7, 1],
  [25, 13, 30, 10, 1],
  [25, 13, 24, 6, 1],
  [13, 19, 6, 19, 1],
  [22, 17, 29, 17, 1],
] as const

const BARK = { main: '#7A4A33', light: '#9C6242' }

/** The twigs of it, 34 across and 30 down, to stand on the trunk that `tree` draws. */
export function branches(brush: Brush, x: number, y: number) {
  for (const [fromX, fromY, toX, toY, thick] of BRANCHES)
    line(brush, PLUM, x + fromX - 1, y + fromY - 1, x + toX - 1, y + toY - 1, thick + 2)
  for (const [fromX, fromY, toX, toY, thick] of BRANCHES)
    line(brush, BARK.main, x + fromX, y + fromY, x + toX, y + toY, thick)
  for (const [fromX, fromY, toX, toY, thick] of BRANCHES) {
    if (thick > 1)
      line(brush, BARK.light, x + fromX, y + fromY, x + toX, y + toY)
  }
  onTheTwigs(brush, x, y)
}

/** Along the branches: the last few leaves, snow, or the first buds. */
function onTheTwigs(brush: Brush, x: number, y: number) {
  const { month } = dressNow()
  const isSnowy = snowNow() > 0
  for (const [index, [fromX, fromY, toX, toY]] of BRANCHES.entries()) {
    if (index === 0)
      continue
    if (isSnowy)
      line(brush, index % 2 === 0 ? SNOW.top : SNOW.face, x + fromX, y + fromY - 1, x + toX, y + toY - 1)
    for (let twig = 0; twig < 3; twig++) {
      const along = 0.45 + twig * 0.27
      const [left, top] = [Math.round(x + fromX + (toX - fromX) * along), Math.round(y + fromY + (toY - fromY) * along)]
      const roll = scatter(left, top, 811)
      if (month === 'March')
        box(brush, roll < 0.5 ? '#7FBB55' : '#B4E07F', left - 1, top - 1, 2, 2)
      else if (month === 'November' && roll < 0.4)
        box(brush, pick(['#C4622D', '#E09A3A', '#9A4527'], left, top, 813), left, top - 1, 2, 2)
    }
  }
}

const PETALS = ['#FFFFFF', '#FFE3EC', '#F7B9CC']

/** April, over the leaves of a round crown `wide` across: thick on a fruit tree and thin on any other. */
export function blossom(brush: Brush, x: number, y: number, wide: number, tall: number, isThick: boolean) {
  for (let cluster = 0; cluster < (isThick ? 46 : 13); cluster++) {
    const [across, down] = [scatter(cluster, wide, 821) * 2 - 1, scatter(cluster, tall, 823) * 2 - 1]
    if (across ** 2 + down ** 2 > 0.86)
      continue
    const [left, top] = [Math.round(x + (across + 1) / 2 * (wide - 3)), Math.round(y + (down + 1) / 2 * (tall - 3))]
    box(brush, pick(PETALS, cluster, 1, 825), left, top, 3, 2)
    box(brush, down > 0.3 ? '#F0A9BE' : '#FFFFFF', left + 1, top + (down > 0.3 ? 2 : -1), 1, 1)
  }
}

const FALLEN = { October: ['#C4622D', '#E09A3A', '#D9762E', '#9A4527'], November: ['#8A5A3C', '#A9703E', '#6E4530'], September: ['#D9A13C', '#B9A24A'] }

/** Round the foot of a tree, on the grass: what has come down. `spread` is how far it goes to each side. */
export function fallenLeaves(brush: Brush, x: number, y: number, spread: number, count = 22) {
  const { month } = dressNow()
  const colours = FALLEN[month as keyof typeof FALLEN]
  if (!colours || snowNow() === 2)
    return
  for (let leaf = 0; leaf < (month === 'September' ? count / 3 : count); leaf++) {
    const [across, down] = [(scatter(leaf, x, 831) + scatter(leaf, y, 832) - 1) * spread, (scatter(leaf, x, 833) - 0.5) * spread * 0.5]
    const [left, top] = [Math.round(x + across), Math.round(y + down)]
    box(brush, pick(colours, leaf, x, 835), left, top, 2, 1)
    if (leaf % 3 === 0)
      box(brush, pick(colours, leaf, y, 837), left + 1, top + 1, 1, 1)
  }
}

/** Gaps in the crown where the leaves have gone, with the twigs showing through. October. */
export function thinned(brush: Brush, x: number, y: number, dark: string) {
  for (const [across, down, wide, tall] of [[6, 20, 3, 2], [22, 8, 3, 2], [25, 24, 3, 2], [13, 26, 4, 2], [12, 13, 2, 2]] as const)
    box(brush, dark, x + across, y + down, wide, tall)
  box(brush, CORAL, x + 20, y + 5, 2, 1)
}

export const isInLeaf = () => ['leaves', 'thin', 'blossom'].includes(treesNow())
