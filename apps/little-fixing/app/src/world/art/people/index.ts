import type { Who } from '@ld/little-fixing-core'
import type { Figure, Person, Step } from './draw'
import { picture, stamp } from '../paint'
import { atTheStall } from './cast/at-the-stall'
import { dov, kit, mags, noor } from './cast/harbour'
import { arthur, fitz, ida, ines, joyce, tomasz } from './cast/hill'
import { merrin } from './cast/other-light'
import { mrCole, olwen } from './cast/pier'
import { dev, len, marta, mrsLall, pat, sunita, wren } from './cast/street'
import { villagers } from './cast/villages'
import { visitors } from './cast/visitors'
import { kept, paintFigure, paintPortrait } from './draw'
import { ASLEEP, bex, LAP, player, PLAYER_COLOURS, SITTING } from './player'

/** Everybody in the village, and down the line from it. Nothing here is painted until somebody asks for it, and then only once. */

export { PERSON, PORTRAIT } from './draw'
export type { Look, Person, Step } from './draw'
export { PLAYER_COLOURS, PLAYER_PORTRAIT } from './player'

/** The twenty, the ones down the line and Merrin, as rows of letters. */
export const PEOPLE: Record<Who, Figure> = {
  'Bex': bex,
  'Len': len,
  'Pat': pat,
  'Wren': wren,
  'Marta': marta,
  'Dev': dev,
  'Mrs Lall': mrsLall,
  'Sunita': sunita,
  'Noor': noor,
  'Mags': mags,
  'Dov': dov,
  'Kit': kit,
  'Fitz': fitz,
  'Joyce': joyce,
  'Arthur': arthur,
  'Tomasz': tomasz,
  'Ines': ines,
  'Olwen': olwen,
  'Mr Cole': mrCole,
  'Ida': ida,
  'Merrin': merrin,
  ...villagers,
}

export const VISITORS = visitors

const people = kept(paintFigure)
const portraits = kept((who: Who) => paintPortrait(PEOPLE[who]))
const portraitUrls = kept((who: Who) => portraits(who).toDataURL())
const poses = kept((rows: string[]) => picture(rows[0]!.length, rows.length, brush => stamp(brush, rows, PLAYER_COLOURS)))

export function paintPlayer(): Person {
  return people(player)
}

export function paintBex(): Person {
  return people(bex)
}

export function paintPerson(who: Who): Person {
  return people(PEOPLE[who])
}

/** One of six people for a crowd. Any whole number will do: they come round again. */
export function paintVisitor(index: number): Person {
  return people(VISITORS[index % VISITORS.length]!)
}

/** Somebody who only ever comes to your stall, by what they are called there. */
export const paintAtTheStall = (name: string): Person | null => atTheStall[name] ? people(atTheStall[name]) : null

/** The body stops at the elbows, and the rest of it is lap. */
const seated = kept((index: number) => {
  const { body, ...figure } = VISITORS[index]!
  return paintFigure({ ...figure, body: { ...body, front: body.front.slice(0, 4), frontLegs: { ...body.frontLegs, stand: LAP } } }).down
})

/** One of the same six, sitting on a step and facing you. */
export function paintVisitorSitting(index: number): Record<Step, HTMLCanvasElement> {
  return seated(index)
}

/** You in bed: your head on the pillow, 16 by 13. */
export function paintAsleep(): HTMLCanvasElement {
  return poses(ASLEEP)
}

/** You on a bench or the end of the bed, from the front. Stand it where your feet would be. */
export function paintSitting(): HTMLCanvasElement {
  return poses(SITTING)
}

/** Head and shoulders, for the speech box and the notebook. Everybody's chin is on the same line. */
export function portrait(who: Who): HTMLCanvasElement {
  return portraits(who)
}

/** The same as a picture address, for an `img`. */
export function portraitUrl(who: Who): string {
  return portraitUrls(who)
}
