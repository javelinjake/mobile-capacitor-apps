import type { Mood } from '@ld/mother-dough-core'

/**
 * Where things go in the jar, on the grid the designs are drawn on: the glass runs from 14 at the rim to 214 at the
 * bottom, and 72 either side of the middle.
 */
export const VIEW = '-88 -38 176 256'
export const FLOOR = 208
export const GLASS = 'M-72 14H72V196Q72 214 54 214H-54Q-72 214 -72 196Z'
/** A cloth, gathered over the rim, and the stripes on one. The icon has it too (brand/build.ts). */
export const CLOTH = 'M-80 16Q-84 4 -74 0Q-60 -26 0 -26Q60 -26 74 0Q84 4 80 16Q40 8 0 8Q-40 8 -80 16Z'
export const STRIPES = 'M-60 -8l12 12M-34 -18l22 24M-4 -24l28 30M30 -22l24 24'
/** The red line. He is at it a moment before he doubles, and over the top a moment after. */
const RED_LINE = 110
const BRIM = 13
const DREGS = 162

/** How high the dough comes, for a level from the rules: 0 is the dregs, 1 is the red line, 2 is over the top. */
export function topOf(level: number): number {
  return Math.round(level <= 1 ? DREGS + (RED_LINE - DREGS) * level : RED_LINE + (BRIM - RED_LINE) * (level - 1))
}

export const isOverTheTop = (level: number) => level >= 1.9

/** The dough, with a surface that has never been smoothed. */
export function doughPath(top: number): string {
  return `M-66 ${top + 12}Q-44 ${top - 8} -18 ${top + 5}T36 ${top + 2}T66 ${top + 10}V194Q66 208 52 208H-52Q-66 208 -66 194Z`
}

/** Each bubble: how far across, how far up as a share of the dough, and how big next to the rest. */
const BUBBLES = [
  [-42, 0.653, 8, 1],
  [30, 0.723, 8, 1.28],
  [48, 0.373, 3, 0.86],
  [-28, 0.256, 2, 1.15],
  [8, 0.14, 1, 0.86],
  [-50, 0.093, 0, 0.72],
  [44, 0.093, 0, 1.15],
  [-6, 0.804, 9, 0.72],
] as const

export function bubblesIn(top: number): { x: number, y: number, r: number }[] {
  const depth = FLOOR - top
  const tenth = (value: number) => Math.round(value * 10) / 10
  return BUBBLES.map(([x, up, lift, size]) => ({ x, y: tenth(FLOOR + lift - up * depth), r: tenth((3.26 + 0.0253 * depth) * size) }))
}

export type Expression = 'smiling' | 'sleepy' | 'delighted' | 'frowning'

export const FACES: Record<Mood | 'fridge', Expression> = {
  justFed: 'sleepy',
  rising: 'smiling',
  doubled: 'delighted',
  settled: 'smiling',
  hungry: 'frowning',
  neglected: 'frowning',
  fridge: 'sleepy',
}

/** The label is stuck to the glass, so it is always in the same place. His face goes under it when he is over the top. */
export const LABEL = { y: 68, height: 32 } as const
const SMALL = 0.72

export function placeFace(top: number, hasLabel: boolean): { y: number, scale: number } {
  const depth = FLOOR - top
  const isShallow = depth < 85
  const middle = (top + FLOOR) / 2 - (isShallow ? 2 : 0)
  return { y: hasLabel ? Math.max(middle, LABEL.y + LABEL.height + 34 * (isShallow ? SMALL : 1)) : middle, scale: isShallow ? SMALL : 1 }
}

/** How big the name can be, and how wide the label is for it. A letter is about 0.6 of its size across. */
export function fitLabel(name: string): { width: number, size: number } {
  const letters = Math.max([...name].length, 1)
  const size = Math.min(19, Math.floor(1080 / (letters * 6)))
  return { size, width: Math.min(122, Math.max(92, Math.round(letters * size * 0.6) + 18)) }
}
