import type { Save, wakingGame, Who } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import type { TreeState } from './tree'
import { dressOf } from '../../../dress'
import { SNOW, wearing } from '../../kit/months'
import { oval } from '../../kit/shapes'
import { paintLight } from '../../light'
import { box, picture, scatter } from '../../paint'
import { paintPerson, paintPlayer } from '../../people'
import { bang, held, HELD } from './instruments'
import { LANTERN, paintLantern, paintTree, TREE } from './tree'

/** One tree at a time, at night, with everybody round it. The next one is just off the edge, and they all walk along to it. */

type Tree = wakingGame.Tree
export type { TreeState } from './tree'

export interface OrchardPlan {
  width: number
  height: number
  middle: number
  /** Where the snow starts, and how far it is from one tree to the next. */
  ground: number
  each: number
}

export function planOrchard(width: number, height: number): OrchardPlan {
  return { width, height, middle: Math.floor(width / 2), ground: height - Math.max(30, Math.min(44, Math.floor(height * 0.24))), each: Math.max(150, Math.floor(width * 0.85)) }
}

export interface OrchardShown {
  /** Which tree is in the middle, and part of the way to the next as everybody walks over to it. */
  turn: number
  states: readonly TreeState[]
  /** How hard Fitz, you and Bea have just hit something, from 0 to 1. */
  fitz: number
  you: number
  bea: number
  /** Everybody at once. */
  all: number
  /** Your own rattle, or Bex’s saucepan. */
  isYours: boolean
  /** Since the snow came off the one in the middle, in seconds, or null. */
  since: number | null
}

/** Never quite dark, with snow about. */
const NIGHT = { colour: [116, 118, 182] as const, lamps: 1, shadows: 0 }
const SKY = ['#3E4C94', '#4A5BA6', '#5B6CB4', '#7484C2'] as const
const FALL = 1.3

/** The sky, the wood on the far side of the hedge and the snow. A bit wider than the screen, because it goes by more slowly than the trees. */
function paintBehind({ width, height, ground }: OrchardPlan, wide: number) {
  return picture(wide, height, (brush) => {
    SKY.forEach((colour, band) => box(brush, colour, 0, Math.floor(ground * band / SKY.length), wide, Math.ceil(ground / SKY.length) + 1))
    for (let star = 0; star < wide / 5; star++)
      box(brush, scatter(star, 5) > 0.8 ? '#FFFFFF' : '#C6D0F4', Math.floor(scatter(star, 1) * wide), Math.floor(scatter(star, 2) * (ground - 26)), scatter(star, 5) > 0.92 ? 2 : 1, 1)
    const moon = Math.floor(width * 0.82)
    const up = Math.max(14, Math.floor(ground * 0.16))
    oval(brush, '#FFFFFF', moon - 9, up - 9, 18, 18)
    oval(brush, SKY[0], moon - 4, up - 11, 16, 16)
    // The wood, and the hedge in front of it with snow along the top.
    for (let tree = -1; tree < wide / 13; tree++) {
      const tall = 14 + Math.floor(scatter(tree, 9) * 14)
      const x = tree * 13 + Math.floor(scatter(tree, 10) * 6)
      for (let row = 0; row < tall; row++)
        box(brush, row < 3 || row % 7 === 0 ? SNOW.shade : '#3F5C6E', x + 8 - Math.floor(row / tall * 8), ground - 6 - tall + row, Math.floor(row / tall * 16) + 1, 1)
    }
    box(brush, '#3A5A54', 0, ground - 9, wide, 12)
    for (let x = 0; x < wide; x += 3) {
      const lump = Math.floor(scatter(x, 12) * 3)
      box(brush, SNOW.face, x, ground - 11 + lump, 3, 4)
      box(brush, SNOW.top, x, ground - 11 + lump, 3, 1)
    }
    box(brush, SNOW.face, 0, ground, wide, height - ground)
    box(brush, SNOW.top, 0, ground, wide, 1)
    for (let drift = 0; drift < wide / 5; drift++)
      box(brush, scatter(drift, 22) > 0.4 ? SNOW.shade : SNOW.top, Math.floor(scatter(drift, 20) * wide), ground + 3 + Math.floor(scatter(drift, 21) * (height - ground - 4)), 4 + Math.floor(scatter(drift, 23) * 9), 1)
  })
}

/** Where people stand, from the middle of the tree out and from the front back. Fitz, you, Joyce and whoever’s tree it is have places of their own. */
const PLACES = [[46, 12], [-62, 15], [62, 14], [-78, 11], [78, 12], [-50, 26], [52, 25], [-68, 27], [70, 26], [-86, 25], [88, 25]] as const
const OWN = { fitz: [-46, 6], owner: [-31, 17], joyce: [30, 16], you: [-7, 1], bea: [-60, 4] } as const

interface Standing { who: Who, x: number, up: number, facing: 'left' | 'right' }

/** Whoever is at the front is the last to be drawn. */
function standing(crowd: readonly Who[], owner: Who): Standing[] {
  const special: Partial<Record<Who, readonly [number, number]>> = { [owner]: OWN.owner, Fitz: OWN.fitz, Joyce: OWN.joyce, Bea: OWN.bea }
  const rest = crowd.filter(who => !special[who])
  const at = crowd.map((who): Standing => {
    const [x, up] = special[who] ?? PLACES[rest.indexOf(who)] ?? [200, 20]
    return { who, x, up, facing: x < 0 ? 'right' : 'left' }
  })
  return at.sort((one, other) => other.up - one.up)
}

export function createOrchardPainter(plan: OrchardPlan, save: Save, trees: readonly Tree[], crowd: readonly Who[]) {
  const { width, height, middle, ground, each } = plan
  const wide = width + 60
  const snowy = <Painted>(paint: () => Painted) => wearing(dressOf('allotments', save), paint)
  const behind = paintBehind(plan, wide)
  const dark = picture(width, height, () => {})
  const painted = new Map<string, HTMLCanvasElement>()
  const treeAs = ({ id }: Tree, state: TreeState) => {
    const key = `${id} ${state}`
    const canvas = painted.get(key) ?? snowy(() => paintTree(id, state))
    painted.set(key, canvas)
    return canvas
  }
  const [shut, lit] = [paintLantern(false), paintLantern(true)]
  const foot = ground + 9

  return (brush: Brush, { turn, states, fitz, you, bea, all, isYours, since }: OrchardShown) => {
    const at = Math.max(0, Math.min(trees.length - 1, Math.round(turn)))
    const xOf = (index: number) => middle + Math.round((index - turn) * each)
    const isWalking = Math.abs(turn - at) > 0.04
    brush.drawImage(behind, -Math.round((turn / trees.length) * (wide - width)), 0)

    const lamps: { x: number, y: number, isLit: boolean }[] = []
    trees.forEach((tree, index) => {
      const x = xOf(index)
      if (Math.abs(x - middle) > width / 2 + TREE.width / 2)
        return
      const shiver = index === at ? Math.round(all * 1.4) : 0
      brush.drawImage(treeAs(tree, states[index]!), x - TREE.width / 2 + shiver, foot - TREE.foot)
      const isOld = index === trees.length - 1
      lamps.push({ x: x + LANTERN.x + shiver, y: foot - (isOld ? LANTERN.old : LANTERN.small), isLit: states[index] === 'awake' })
    })
    if (since !== null && since < FALL)
      falling(brush, middle, foot, since)

    const step = isWalking ? (Math.floor(turn * 14) % 2 === 0 ? 'left' : 'right') : 'stand'
    const owner = trees[at]!.who
    for (const { who, x, up, facing } of standing(crowd, owner)) {
      const mine = who === 'Fitz' ? fitz : who === 'Bea' ? bea : 0
      const hop = Math.round(Math.abs(mine) * 2 + Math.abs(all) * (3 + Math.abs(x) % 3))
      const [left, feet] = [middle + x - 7, height - up]
      brush.drawImage(paintPerson(who)[isWalking ? 'right' : facing][step], left, feet - 26 - hop)
      const carries = HELD[who]
      if (carries)
        held(brush, carries, facing === 'right' ? left + 11 : left - 5, feet - 13 - hop - Math.round(Math.abs(mine) * 3))
    }
    const hop = Math.round(Math.abs(you) * 2 + Math.abs(all) * 3)
    const [youX, youFeet] = [middle + OWN.you[0], height - OWN.you[1]]
    brush.drawImage(paintPlayer()[isWalking ? 'right' : 'up'][step], youX, youFeet - 26 - hop)
    held(brush, isYours ? 'rattle' : 'saucepan', youX + 12, youFeet - 16 - hop - Math.round(Math.abs(you) * 4))

    paintLight(dark, { ...NIGHT, colour: [...NIGHT.colour] }, [
      { x: middle - 34, y: height - 16, reach: { x: 58, y: 26 } },
      { x: middle + 40, y: height - 16, reach: { x: 52, y: 24 } },
      ...lamps.filter(({ isLit }) => isLit).map(({ x, y }) => ({ x: x - 8, y: y + 12, reach: { x: 76, y: 62 } })),
    ])
    brush.globalCompositeOperation = 'multiply'
    brush.drawImage(dark, 0, 0)
    brush.globalCompositeOperation = 'source-over'

    for (const { x, y, isLit } of lamps)
      brush.drawImage(isLit ? lit : shut, x - 5, y)
    if (Math.abs(fitz) > 0.25)
      bang(brush, middle + OWN.fitz[0] + 10, height - OWN.fitz[1] - 20, 'TOK')
    if (Math.abs(bea) > 0.25)
      bang(brush, middle + OWN.bea[0] - 4, height - OWN.bea[1] - 34, 'BOM')
    if (Math.abs(you) > 0.25)
      bang(brush, youX + 15, youFeet - 22, isYours ? 'CHK' : 'DONK')
  }
}

/** All of it off the branches, more or less at once. */
function falling(brush: Brush, middle: number, foot: number, since: number) {
  for (let flake = 0; flake < 46; flake++) {
    const late = scatter(flake, 31) * 0.35
    if (since < late)
      continue
    const from = foot - 60 - scatter(flake, 32) * 70
    const y = Math.round(from + 210 * (since - late) ** 2)
    if (y > foot + 4)
      continue
    const big = scatter(flake, 33) > 0.6 ? 3 : 2
    box(brush, flake % 3 === 0 ? SNOW.shade : SNOW.top, Math.round(middle + (scatter(flake, 34) - 0.5) * 118 + Math.sin(since * 9 + flake) * 2), y, big, big)
  }
}
