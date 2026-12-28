import type { FinishId } from '@ld/little-fixing-core'
import { PLUM } from '../paint'
import { BEACH_INK } from './from-the-beach'
import { INK } from './ink'

/** A thing printed in a finish is every shade of that one spool: the brightest places first, then down to the darkest. */
export const FINISH_TONES: Record<FinishId, readonly [string, string, string, string]> = {
  silk: ['#FFF0FA', '#F0B4DC', '#CC7FC4', '#8E4F9C'],
  wood: ['#F0C48C', '#CF9558', '#A2683A', '#6E4530'],
  glow: ['#FBFFE0', '#DDF7A0', '#A9DE74', '#5FA04E'],
  beach: ['#FFF3DC', '#EBCB9A', '#CBA36E', '#94704A'],
}

/** How light a colour looks, from 0 to 1. */
function lightness(colour: string): number {
  const [red, green, blue] = [1, 3, 5].map(at => Number.parseInt(colour.slice(at, at + 2), 16) / 255) as [number, number, number]
  return red * 0.3 + green * 0.59 + blue * 0.11
}
const LEAST = [0.78, 0.6, 0.4] as const

/** What each letter of an icon is painted in: its own colours, or the finish’s. The outline is plum either way. */
export function inkIn(finish?: FinishId): Record<string, string> {
  if (!finish)
    return INK
  const inks = Object.fromEntries(Object.entries(INK).map(([letter, colour]) => {
    const tone = LEAST.findIndex(least => lightness(colour) >= least)
    return [letter, colour === PLUM ? PLUM : FINISH_TONES[finish].at(tone)!]
  }))
  return finish === 'beach' ? { ...inks, ...BEACH_INK } : inks
}
