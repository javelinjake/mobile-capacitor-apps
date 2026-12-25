import type { Moment, Sprite } from './types'
import { LIT_PUDDLES, paintPuddleLit } from '../art/street/ground'
import { TRAM } from '../art/street/tram'
import { AT_THE_STOP } from './street-tram'

/** Lamplight lying in the puddles. Lit things are drawn over everything, so each goes out while you or the tram stand over it. */

interface Box { x: number, y: number, width: number, height: number }

function meets(one: Box, other: Box) {
  return one.x < other.x + other.width && other.x < one.x + one.width && one.y < other.y + other.height && other.y < one.y + one.height
}

/** You, from your hat to your feet. */
const bodyOf = ({ x, y }: { x: number, y: number }): Box => ({ x: x * 16 + 1, y: y * 16 - 8, width: 14, height: 24 })
/** From its roof down. The arm above that is thin enough to see round. */
const ROOF = 61
const tramBox = (along: number): Box => ({ x: AT_THE_STOP.x + along, y: AT_THE_STOP.feet - ROOF, width: TRAM.width, height: ROOF })

/** Whether anything is over a puddle. `along` is how far from its stop the tram is. */
export function isCovered(puddle: Box, you: { x: number, y: number }, along: number): boolean {
  return meets(puddle, bodyOf(you)) || meets(puddle, tramBox(along))
}

export function litPuddles(tramIsAt: (moment: Moment) => number): Sprite[] {
  return LIT_PUDDLES.map((puddle, index): Sprite => ({
    name: `puddle-lit-${index}`,
    x: puddle.x,
    feet: puddle.y + puddle.height,
    isLit: true,
    looks: { plain: () => paintPuddleLit(puddle) },
    now: moment => isCovered(puddle, moment.you, tramIsAt(moment)) ? null : 'plain',
  }))
}
