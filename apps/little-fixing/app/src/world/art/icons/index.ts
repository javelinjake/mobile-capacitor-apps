import { readCopy } from '@ld/little-fixing-core'
import { dyed, picture, stamp } from '../paint'
import { APART } from './apart'
import { AWAY } from './away'
import { BEACH_BITS } from './beach-bits'
import { BIG_DAY_THINGS } from './big-days'
import { BREAK_ICONS } from './breaks'
import { DAYS } from './days'
import { DESIGNS } from './designs'
import { FINDS } from './finds'
import { inkIn } from './finished'
import { FIREWORK_ICONS } from './fireworks'
import { FROM_AFAR } from './from-afar'
import { lumpy, speckled } from './from-the-beach'
import { HARBOUR_AND_ALLOTMENTS } from './harbour-and-allotments'
import { HOME_AND_STREET } from './home-and-street'
import { HOUSE } from './house'
import { OTHER_LIGHT } from './other-light'
import { PIER_AND_STATION } from './pier-and-station'
import { PIER_PRIZES } from './pier-prizes'
import { PLAN_PIECES } from './plans'
import { QUESTS } from './quests'
import { SPOOLS } from './spools'
import { THINGS } from './things'
import { VILLAGE_ICONS } from './villages'
import { WORKS_TO_LIGHTHOUSE } from './works-to-lighthouse'

/**
 * A small picture of everything you can make, buy or be handed. Ids are the ones in `core/src/rules`, and these:
 * `parcel`, `coin`, `ticket`, `drawing-quarter`, `lens-gear-piece`, `card`, and `spool-PLA` with one for each other plastic
 * and each finish. The ducks you can win on the pier are in `pier-prizes.ts`, what is on a day of the calendar in `days.ts`,
 * what you make for a big one in `big-days.ts`, the ways a thing can break in `breaks.ts`, what is left out on kerb day in
 * `apart.ts`, and what you have only a drawing of in `designs.ts`. Anything can be asked for in a finish as well, the way the
 * box for the stall keeps it: `dragon-eggs in silk`.
 */
export const ICONS: Record<string, readonly string[]> = {
  ...HOME_AND_STREET,
  ...HARBOUR_AND_ALLOTMENTS,
  ...PIER_AND_STATION,
  ...PIER_PRIZES,
  ...WORKS_TO_LIGHTHOUSE,
  ...QUESTS,
  ...HOUSE,
  ...OTHER_LIGHT,
  ...AWAY,
  ...PLAN_PIECES,
  ...THINGS,
  ...DESIGNS,
  ...SPOOLS,
  ...DAYS,
  ...BIG_DAY_THINGS,
  ...BREAK_ICONS,
  ...FIREWORK_ICONS,
  ...APART,
  ...VILLAGE_ICONS,
  ...BEACH_BITS,
  ...FINDS,
  ...FROM_AFAR,
}

/** How wide and high an icon is painted: 12 pixels of drawing, and one of outline all round. */
export const ICON_SIZE = 14

const CLEAR = '.'
const HOLE = 'o'
const NEXT_TO = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const

/** The rows of an icon with its plum outline round it: 14 rows of 14. An id with no icon is all clear. */
export function outlinedRows(id: string): string[] {
  const { item, finish, isLumpy } = readCopy(id)
  const plain = ICONS[item] ?? []
  const rows = finish !== 'beach' ? plain : isLumpy ? lumpy(plain) : speckled(plain)
  const letter = (across: number, down: number) => rows[down]?.[across] ?? CLEAR
  const isPainted = (across: number, down: number) => letter(across, down) !== CLEAR && letter(across, down) !== HOLE
  return Array.from({ length: ICON_SIZE }, (_row, y) =>
    Array.from({ length: ICON_SIZE }, (_letter, x) => {
      const [across, down] = [x - 1, y - 1]
      const isOutline = letter(across, down) === CLEAR && NEXT_TO.some(([right, below]) => isPainted(across + right, down + below))
      return isOutline ? 'K' : letter(across, down)
    }).join(''))
}

const canvases = new Map<string, HTMLCanvasElement>()
const urls = new Map<string, string>()

/** Makes a thing the first time it is asked for, and hands back the same one from then on. */
function kept<Kept>(made: Map<string, Kept>, key: string, make: () => Kept): Kept {
  const before = made.get(key)
  if (before !== undefined)
    return before
  const now = make()
  made.set(key, now)
  return now
}

/** The shape of an icon and nothing else, holes and all. */
const shapeRows = (id: string) => outlinedRows(id).map(row => row.replace(/[^.]/g, 'K'))

const inkOf = (id: string) => inkIn(readCopy(id).finish)

const paintRows = (rows: string[], ink: Record<string, string>) => picture(ICON_SIZE, ICON_SIZE, brush => stamp(brush, rows, ink))

/** The rows as a drawing made of squares, a run of one colour at a time. It is sharp at any size and needs no canvas. */
function drawingUrl(rows: string[], ink: Record<string, string>): string {
  const squares = rows.flatMap((row, y) =>
    [...row.matchAll(/(.)\1*/g)].map(({ 0: run, index }) => {
      const colour = ink[run[0]!]
      return colour ? `<rect x="${index}" y="${y}" width="${run.length}" height="1" fill="${colour}"/>` : ''
    }))
  const drawing = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ICON_SIZE} ${ICON_SIZE}" width="${ICON_SIZE}" height="${ICON_SIZE}" shape-rendering="crispEdges">${squares.join('')}</svg>`
  return `data:image/svg+xml,${encodeURIComponent(drawing)}`
}

/**
 * An icon for the world. Everybody gets the same canvas, so draw from it and never on it. It is painted once and kept, so a
 * month never dyes it: a print is as green in October as it was in May.
 */
export const icon = (id: string): HTMLCanvasElement => kept(canvases, id, () => dyed(null, () => paintRows(outlinedRows(id), inkOf(id))))

/** What a hook with nothing on it yet shows: the shape of the icon in one flat colour. */
export const silhouette = (id: string, colour: string): HTMLCanvasElement => kept(canvases, `${id} ${colour}`, () => paintRows(shapeRows(id), { K: colour }))

/** An icon for an `<img>`. Make it a whole number of times `ICON_SIZE` across, so every pixel comes out the same size. */
export const iconUrl = (id: string): string => kept(urls, id, () => drawingUrl(outlinedRows(id), inkOf(id)))

/** A silhouette for an `<img>`. */
export const silhouetteUrl = (id: string, colour: string): string => kept(urls, `${id} ${colour}`, () => drawingUrl(shapeRows(id), { K: colour }))
