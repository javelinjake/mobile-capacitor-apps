import type { Month } from '@ld/little-fixing-core'
import type { Fussy } from '../art/kit/months'
import type { Moment, Sprite } from '../places/types'
import { paintGull } from '../art/harbour/chips'
import { dressNow } from '../art/kit/months'
import { paintWashingLine } from '../art/kit/street-things'
import { paintAppleCrates, paintBonfire, paintConkers, paintLeafHeap, paintLogs, paintPumpkin, paintPumpkins, paintToadstools, paintWeb } from '../art/months/autumn'
import { paintDaffodils, paintFoxgloves, paintLeaves, paintPetals, paintSnowdrops, paintTallSunflowers, paintTulipRow, paintTulips } from '../art/months/flowers'
import { paintBlueWindbreak, paintBucketAndSpade, paintBunting, paintCone, paintHeat, paintIceCreamSign, paintPaddlingPool, paintParasol, paintStrawberryTable, paintWindbreak } from '../art/months/seaside'
import { paintKite, paintLamb, paintUmbrella } from '../art/months/spring'
import { paintBigTree, paintBigTreeLit, paintIce, paintIcicles, paintLights, paintLightsLit, paintLittleTree, paintRobin, paintSledge, paintSnowman, paintWreath } from '../art/months/winter'
import { TEAL } from '../art/paint'
import { paintDeckchairs } from '../art/pier/bits'
import { takeTurns } from '../places/types'

/** Everything a month can bring, and the ways of putting it somewhere. */

/**
 * `ground` stands on it, so it has to be somewhere nobody can walk, in this month and every other: the map never changes.
 * `floor` is flat and you walk over it. `wall` is on something that is there already. `air` is over your head.
 */
export type Where = 'ground' | 'floor' | 'wall' | 'air'
export type MonthThing = Omit<Sprite, 'name'> & { on: Where, sheet: string, fussy?: Fussy }
/** What a room has in each month. May has nothing: it is what was drawn first. */
export type RoomMonths = Partial<Record<Exclude<Month, 'May'>, MonthThing[]>>

interface Drawing {
  paint: (look: number) => HTMLCanvasElement
  /** How many looks it has, and how long each lasts. */
  looks?: readonly [count: number, seconds: number]
  /** Only out in some of the month’s weather. */
  fussy?: Fussy
  /** Gone by the time the lamps are lit. */
  isOnlyByDay?: true
}

const DRAWINGS = {
  'foxgloves': { paint: paintFoxgloves },
  'strawberries': { paint: paintStrawberryTable },
  'windbreak': { paint: () => paintWindbreak() },
  'blue windbreak': { paint: paintBlueWindbreak },
  'parasol': { paint: () => paintParasol() },
  'green parasol': { paint: () => paintParasol(TEAL) },
  'deckchairs': { paint: paintDeckchairs },
  'paddling pool': { paint: paintPaddlingPool },
  'bucket and spade': { paint: paintBucketAndSpade },
  'heat': { paint: paintHeat, looks: [4, 0.35], fussy: 'heat', isOnlyByDay: true },
  'tall sunflowers': { paint: paintTallSunflowers },
  'ice cream sign': { paint: paintIceCreamSign },
  'cone': { paint: paintCone },
  'gull': { paint: look => paintGull(look === 0 ? 'standing' : 'looking'), looks: [2, 1.9] },
  'apple crates': { paint: paintAppleCrates },
  'conkers': { paint: paintConkers },
  'web': { paint: paintWeb },
  'pumpkins': { paint: paintPumpkins },
  'pumpkin': { paint: paintPumpkin },
  'toadstools': { paint: paintToadstools },
  'leaf heap': { paint: () => paintLeafHeap(dressNow().month === 'October' ? 'October' : 'November') },
  // Two days of finding things, and a bit more of it every two days after that.
  'bonfire': { paint: () => paintBonfire(Math.min(4, Math.ceil(dressNow().day / 2))) },
  'logs': { paint: paintLogs },
  'little tree': { paint: paintLittleTree },
  'wreath': { paint: paintWreath },
  'snowman': { paint: () => paintSnowman(dressNow().day) },
  'sledge': { paint: paintSledge },
  'snowdrops': { paint: paintSnowdrops },
  'robin': { paint: look => paintRobin(look === 1), looks: [2, 1.6] },
  'daffodils': { paint: paintDaffodils },
  'washing': { paint: paintWashingLine, looks: [2, 0.7] },
  'kite': { paint: paintKite, looks: [2, 0.5], fussy: 'kite' },
  'tulips': { paint: paintTulips },
  'lamb': { paint: look => paintLamb(look === 0), looks: [2, 2.3] },
  'umbrella': { paint: () => paintUmbrella() },
  'yellow umbrella': { paint: () => paintUmbrella('yellow') },
} satisfies Record<string, Drawing>
export type ThingName = keyof typeof DRAWINGS

/** Its looks, and which one it is on. Things side by side take their turns a little apart. */
function looksOf(name: ThingName, x: number): Pick<MonthThing, 'sheet' | 'looks' | 'now' | 'fussy'> {
  const { paint, looks: [count, seconds] = [1, 1], fussy, isOnlyByDay }: Drawing = DRAWINGS[name]
  return { sheet: `month-${name}`, looks: look => paint(Number(look)), now: ({ now, isCalm, lamps }) => isOnlyByDay && lamps > 0.5 ? null : String(takeTurns({ now: now + x * 0.13, isCalm }, count, seconds)), fussy }
}

/** On its own feet, where nobody can walk. */
export const stands = (name: ThingName, x: number, feet: number): MonthThing => ({ ...looksOf(name, x), on: 'ground', x, feet })
/** Flat on the floor, under everybody. */
export const lies = (name: ThingName, x: number, feet: number): MonthThing => ({ ...looksOf(name, x), on: 'floor', layer: 'floor', x, feet })
/** On a wall or a roof that is painted into the place. */
export const hangs = (name: ThingName, x: number, feet: number): MonthThing => ({ ...looksOf(name, x), on: 'wall', layer: 'floor', x, feet })
/** On something that stands up by itself, `up` from its feet: drawn just after it. */
export const perches = (name: ThingName, x: number, feet: number, up: number): MonthThing => ({ ...looksOf(name, x), on: 'wall', x, feet: feet + 0.05, at: () => ({ x: 0, y: -up }) })

const sway = ({ now, isCalm }: Moment, x: number, reach: number) => isCalm ? 0 : Math.round(Math.sin(now * 0.9 + x) * reach)
/** Up in the wind, on the end of somebody's string. */
export const flies = (name: ThingName, x: number, feet: number): MonthThing => ({ ...looksOf(name, x), on: 'air', layer: 'over', x, feet, at: moment => ({ x: sway(moment, x, 5), y: sway(moment, x + 1.7, 4) }) })

/** A patch of leaves, or petals, `width` by `height`. */
export function strewn(what: 'leaves' | 'petals', x: number, y: number, width: number, height: number): MonthThing {
  return {
    sheet: `month-${what}-${width}-${height}`,
    looks: { patch: () => what === 'leaves' ? paintLeaves(width, height) : paintPetals(width, height) },
    on: 'floor',
    layer: 'floor',
    x,
    feet: y + height,
  }
}
export const ice = (x: number, y: number, width: number, height: number): MonthThing => ({ sheet: `month-ice-${width}`, looks: { ice: () => paintIce(width, height) }, fussy: 'ice', on: 'floor', layer: 'floor', x, feet: y + height })
export const tulipRow = (x: number, feet: number, width: number): MonthThing => ({ sheet: `month-tulips-${width}`, looks: { row: () => paintTulipRow(width) }, on: 'ground', x, feet })

/** Somewhere to tie it to: over the street, or on a wall, or along something that stands at `feet`. */
type Along = 'over' | 'floor' | { feet: number }

function strung(x: number, y: number, tall: number, along: Along): Pick<MonthThing, 'x' | 'feet' | 'on' | 'layer' | 'at'> {
  if (typeof along === 'string')
    return { x, feet: y + tall, layer: along, on: along === 'over' ? 'air' : 'wall' }
  return { x, feet: along.feet + 0.05, on: 'wall', at: () => ({ x: 0, y: y + tall - along.feet }) }
}

/** Under a gutter, from its top left. */
export function icicles(x: number, y: number, width: number, along: Along = 'floor'): MonthThing {
  return {
    sheet: `month-icicles-${width}`,
    looks: { icicles: () => paintIcicles(width) },
    ...strung(x, y, 10, along),
  }
}

export function bunting(x: number, y: number, width: number, sag: number, along: Along = 'over'): MonthThing {
  return {
    sheet: `month-bunting-${width}-${sag}`,
    looks: { bunting: () => paintBunting(width, sag) },
    ...strung(x, y, sag + 11, along),
  }
}

/** Bulbs on a wire, and the same ones after dark. */
export function lights(x: number, y: number, width: number, sag: number, along: Along = 'over'): MonthThing[] {
  const sheet = `month-lights-${width}-${sag}`
  return [
    { sheet, looks: { wire: () => paintLights(width, sag) }, ...strung(x, y, sag + 8, along) },
    { sheet: `${sheet}-lit`, looks: look => paintLightsLit(width, sag, Number(look)), now: moment => String(takeTurns(moment, 3, 0.8)), isLit: true, on: 'air', x, feet: y + sag + 8 },
  ]
}

/** One of the big ones, and its bulbs after dark. */
export function bigTree(x: number, feet: number, hasStar = true): MonthThing[] {
  const sheet = hasStar ? 'month-big-tree' : 'month-bare-tree'
  return [
    { sheet, looks: { tree: () => paintBigTree(hasStar) }, on: 'ground', x, feet },
    { sheet: `${sheet}-lit`, looks: look => paintBigTreeLit(Number(look), hasStar), now: moment => String(takeTurns(moment, 3, 0.9)), isLit: true, on: 'air', x, feet },
  ]
}
