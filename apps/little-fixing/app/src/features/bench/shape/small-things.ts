import type { Brush } from '@/world/art/paint'
import { INK } from '@/world/art/icons/ink'
import { box, PLUM } from '@/world/art/paint'

/** Things you know the size of, to stand beside something in a photograph: the same one small and brown, and as it really is. */

/** What is at a place on it, from 0 to 1 across and down. Null where there is nothing. */
type Look = (across: number, down: number) => string | null

/** A card ticket with a bite out of each end, a stripe and some words nobody reads. */
const ticket: Look = (across, down) => {
  if (Math.hypot(Math.min(across, 1 - across) * 1.7, down - 0.5) < 0.16)
    return null
  if (down < 0.24)
    return INK.R!
  const isWords = (down > 0.42 && down < 0.52 && across > 0.24 && across < 0.76) || (down > 0.64 && down < 0.74 && across > 0.24 && across < 0.58)
  return isWords ? INK.f! : across + down < 0.95 ? INK.A! : INK.Y!
}

/** A stationmaster’s cap, from the front. */
const cap: Look = (across, down) => {
  const aside = Math.abs(across - 0.5)
  if (down < 0.42)
    return aside < 0.3 + down * 0.42 ? down < 0.12 ? INK.u! : INK.b! : null
  if (down < 0.64)
    return aside < 0.4 ? aside < 0.07 ? INK.Y! : INK.R! : null
  return aside < 0.5 - (down - 0.64) * 0.75 ? down < 0.76 ? INK.d! : INK.n! : null
}

/** Cut corner to corner, with something green in it. */
const sandwich: Look = (across, down) => {
  if (across + (1 - down) * 0.9 > 1.02 && down < 0.9)
    return null
  if (down < 0.3 || down > 0.72)
    return down > 0.9 || across < 0.05 ? INK.Z! : INK.E!
  return down < 0.44 ? INK.G! : down < 0.58 ? INK.k! : INK.J!
}

/** A house brick, with the dip in the top that the mortar goes in. */
const brick: Look = (across, down) => {
  if (down < 0.34)
    return across > 0.24 && across < 0.76 && down > 0.12 && down < 0.26 ? INK.r! : INK.O!
  return down > 0.86 ? INK.r! : INK.R!
}

const LOOKS: Record<string, Look> = { 'a ticket': ticket, 'Arthur’s hat': cap, 'a sandwich': sandwich, 'a brick': brick }
/** A plain card, for something nobody has drawn yet. */
const plain: Look = (across, down) => across + down < 1 ? INK.E! : INK.w!

export const isThingDrawn = (name: string): boolean => name in LOOKS

/** `isOld` is in the photograph, where everything is brown. */
export function paintThing(brush: Brush, name: string, x: number, y: number, width: number, height: number, isOld: boolean) {
  const look = LOOKS[name] ?? plain
  const at = (across: number, down: number) => across < 0 || down < 0 || across >= width || down >= height ? null : look((across + 0.5) / width, (down + 0.5) / height)
  for (let down = 0; down < height; down++) {
    for (let across = 0; across < width; across++) {
      const colour = at(across, down)
      if (!colour)
        continue
      const isEdge = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([aside, below]) => !at(across + aside!, down + below!))
      box(brush, isOld ? isEdge ? INK.m! : INK.i! : isEdge ? PLUM : colour, x + across, y + down, 1, 1)
    }
  }
}
