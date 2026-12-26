import type { eggGame } from '@ld/little-fixing-core'
import { CORAL, CREAM, picture, PLUM, stamp, TEAL, YELLOW } from '../../paint'
import { PERSON } from '../../people'

/** The eggs: six sorts, and the bright ones are painted six ways. They are the same size on the street as in the box. */

type Kind = eggGame.EggKind

export const EGG = { width: 7, height: 8 }

const SHAPE = [
  '..KKK..',
  '.KaabK.',
  '.KabbK.',
  'KccccdK',
  'KcbbbdK',
  'KbbbbdK',
  '.KbddK.',
  '..KKK..',
]
/** With spots, for every other bright one. */
const SPOTTED = [
  '..KKK..',
  '.KaabK.',
  '.KacbK.',
  'KabbbcK',
  'KbcbbdK',
  'KbbbcdK',
  '.KcddK.',
  '..KKK..',
]
/** `a` is the light on it, `b` is what it is, `c` is what is painted on it, and `d` is the side away from the sun. */
const BRIGHT = [
  { a: '#FFC9BC', b: CORAL, c: CREAM, d: '#B23F3A' },
  { a: '#BDEFE8', b: TEAL, c: YELLOW, d: '#14706F' },
  { a: '#FFE9A8', b: YELLOW, c: CORAL, d: '#C48A22' },
  { a: '#FFE3F0', b: '#F6A8C6', c: '#7A5BB5', d: '#C8709A' },
  { a: '#D8ECFF', b: '#6FA8E0', c: CREAM, d: '#3F6FA8' },
  { a: '#EBDDFF', b: '#A98BDC', c: '#FFE09A', d: '#6F52A3' },
]
const OTHERS: Record<Exclude<Kind, 'bright'>, Record<string, string>> = {
  clear: { K: '#6C8FB8', a: '#FFFFFF', b: 'rgba(206, 232, 250, 0.62)', c: 'rgba(206, 232, 250, 0.62)', d: 'rgba(146, 190, 226, 0.75)' },
  bouncy: { a: '#C9F7B4', b: '#6CCB5F', c: '#3E9B4F', d: '#2F7A45' },
  silk: { a: '#FFFFFF', b: '#F0B4DC', c: '#FFF0FA', d: '#8E4F9C' },
  wood: { a: '#F0C48C', b: '#CF9558', c: '#A2683A', d: '#6E4530' },
  glow: { a: '#FBFFE0', b: '#DDF7A0', c: '#FBFFE0', d: '#A9DE74' },
}

/** One egg. `number` is only for the bright ones, which are none of them the same. */
export function paintEgg(kind: Kind, number = 0): HTMLCanvasElement {
  const rows = kind === 'bright' && number % 2 === 1 ? SPOTTED : SHAPE
  const colours = kind === 'bright' ? BRIGHT[number % BRIGHT.length]! : OTHERS[kind]
  return picture(EGG.width, EGG.height, brush => stamp(brush, rows, { K: PLUM, ...colours }))
}

/** The top of one, behind or inside something: that many rows of it. */
export function paintPeeping(kind: Kind, number: number, rows: number): HTMLCanvasElement {
  return picture(EGG.width, rows, brush => brush.drawImage(paintEgg(kind, number), 0, 0))
}

const urls = new Map<Kind, string>()
/** For an `<img>`, on the button you pick it with. */
export function eggUrl(kind: Kind): string {
  const url = urls.get(kind) ?? paintEgg(kind).toDataURL()
  urls.set(kind, url)
  return url
}

/** How much higher a hat sits with an egg under it, and how much of somebody is hat. */
const HAT = { up: 5, rows: 8 }

/** Somebody with an egg under their hat, who would rather that you did not mention it. */
export function paintHatOnEgg(person: HTMLCanvasElement, egg: HTMLCanvasElement): HTMLCanvasElement {
  return picture(PERSON.width, PERSON.height + HAT.up, (brush) => {
    brush.drawImage(person, 0, HAT.rows, PERSON.width, PERSON.height - HAT.rows, 0, HAT.rows + HAT.up, PERSON.width, PERSON.height - HAT.rows)
    brush.drawImage(egg, Math.floor((PERSON.width - EGG.width) / 2), HAT.rows - 2)
    brush.drawImage(person, 0, 0, PERSON.width, HAT.rows, 0, 0, PERSON.width, HAT.rows)
  })
}
