import type { Save, Who } from '../../rules/types'
import { bigDayDice } from '../../rules/big-day'
import numbers from './numbers.json'
import pictures from './pictures.json'

/**
 * The Lantern Walk: a pane of plastic ten squares by ten, and each square one of four thicknesses. Thin plastic lets the light
 * through and thick plastic does not, so there is nothing much to see until it is lit. There is no right picture. There is
 * only one that lets enough light out to walk by, and has something on it.
 */

/** A hundred thicknesses, row by row from the top left: 0 for as thin as it goes, to 3 for as thick. */
export type Lantern = string
export type Thickness = 0 | 1 | 2 | 3
export type PictureId = keyof typeof pictures
/** What colour of plastic somebody chose. */
export type Tint = 'amber' | 'rose' | 'sea' | 'sky' | 'violet'
export type Shine = 'glowed' | 'bright' | 'dark'

export const ACROSS = numbers.across
export const THICKNESSES: readonly Thickness[] = [0, 1, 2, 3]
const SQUARES = ACROSS * ACROSS

/** Nothing drawn yet: thin all over. */
export const EMPTY_PANE: Lantern = '0'.repeat(SQUARES)
export const PICTURE_IDS = Object.keys(pictures) as PictureId[]
export const pictureOf = (id: PictureId): Lantern => pictures[id].join('')

/** Whether what is in a save is something that can be hung up. */
export const isLantern = (lantern: string): boolean => lantern.length === SQUARES && /^[0-3]+$/.test(lantern)

export const thicknessAt = (lantern: Lantern, square: number): Thickness => Number(lantern[square]) as Thickness

/** One square made as thick as this. The very same pane when it was already, or there is no such square. */
export function lay(lantern: Lantern, square: number, thickness: Thickness): Lantern {
  return square < 0 || square >= SQUARES || thicknessAt(lantern, square) === thickness
    ? lantern
    : `${lantern.slice(0, square)}${thickness}${lantern.slice(square + 1)}`
}

/** What it is like to walk behind: a picture, a lamp with nothing on it, or a box with a light shut in it. */
export function howItShines(lantern: Lantern): Shine {
  const thick = THICKNESSES.filter(thickness => thickness >= numbers.thickFrom).reduce<number>((sum, thickness) => sum + lantern.split(String(thickness)).length - 1, 0)
  if (thick < numbers.leastThick)
    return 'bright'
  return SQUARES - thick < numbers.leastThin ? 'dark' : 'glowed'
}

/** The twelve in Wren’s folder this year, in the order she keeps them. */
export function picturesFor(save: Pick<Save, 'seed' | 'day'>): PictureId[] {
  const picked = bigDayDice(save, 'lantern-walk', 'folder').shuffle(PICTURE_IDS).slice(0, numbers.onOffer)
  return PICTURE_IDS.filter(id => picked.includes(id))
}

export interface Walker {
  who: Who
  tint: Tint
  lantern: Lantern
}

/** It prints from the bottom up, so somebody who was late has the bottom half of one. */
const halfOf = (lantern: Lantern): Lantern => EMPTY_PANE.slice(0, SQUARES / 2) + lantern.slice(SQUARES / 2)

/** Everybody behind you, in the order they fall in, and what is on theirs this year. */
export function walkersFor(save: Pick<Save, 'seed' | 'day'>): Walker[] {
  const dice = bigDayDice(save, 'lantern-walk', 'walkers')
  return numbers.walkers.map(({ who, tint, pictures: theirs, isHalfDone }) => {
    const lantern = pictureOf(dice.pick(theirs) as PictureId)
    return { who: who as Who, tint: tint as Tint, lantern: isHalfDone ? halfOf(lantern) : lantern }
  })
}

export type Along = keyof typeof numbers.alongTheWay

/** Which of the things that can be said in each part of the way is this year, counting from nought. `guesses` is who has the first go at what your picture is. */
export function alongTheWay(save: Pick<Save, 'seed' | 'day'>): Record<Along, number> {
  const dice = bigDayDice(save, 'lantern-walk', 'way')
  return Object.fromEntries(Object.entries(numbers.alongTheWay).map(([where, count]) => [where, dice.int(0, count - 1)])) as Record<Along, number>
}
