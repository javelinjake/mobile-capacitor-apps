import type { Save } from '@ld/little-fixing-core'
import type { Moment, Sprite } from './types'
import { awayPlaces, ownPrinters, postcardWall } from '@ld/little-fixing-core'
import { paintJumperCupboard, paintJumpersOut, paintPrinterFeet, paintRattle, paintScrews } from '../art/home/bedroom-things'
import { paintPegs, PEGBOARD, pegNames } from '../art/home/pegboard'
import { CORK, paintCork } from '../art/home/postcards'
import { finishSprites, printerSprites, shelfSprite } from './common'
import { takeTurns, untilMended } from './types'

/** Your printers, the pegboard over them, and what Bex wants mending up here. */

const corks = new WeakMap<Save['letters'], string | null>()
/** The pictures on the cork, and no cork until there is one. Asked every frame. */
function corkNames(save: Save): string | null {
  const known = corks.get(save.letters)
  if (known !== undefined)
    return known
  const wall = postcardWall(save)
  const names = wall.some(card => card !== null) ? wall.map((card, place) => card ? awayPlaces[place]!.id : '').join('/') : null
  corks.set(save.letters, names)
  return names
}

/** The first one stands where it always has, and the second goes in on its left. */
const DESK = { printers: [116, 88], feet: 11 }
const isIn = (part: string) => ({ save }: Pick<Moment, 'save'>) => save.fitted[part] !== undefined
const hasFeet = isIn('printer-feet')
const hasPegs = isIn('shelf-pegs')

/** Your printers live up here until you have somewhere bigger. */
export const isInBedroom = (save: Save) => save.place === 'box-room'
const printerOn = (save: Save, slot: number) => isInBedroom(save) ? ownPrinters(save)[slot] : undefined

/** A pixel this way, a pixel that way, and a hop. */
const WALKS = [{ x: 0, y: 0 }, { x: 1, y: -1 }, { x: 0, y: 0 }, { x: -1, y: 0 }]

/** On hard feet a printer walks while it prints, and ends up an inch to the left. */
function onItsFeet(slot: number): Sprite[] {
  return printerSprites(slot, DESK.printers[slot]!, DESK.feet, isInBedroom).map((sprite): Sprite => ({
    ...sprite,
    breaksWith: 'printer-feet',
    at: (moment) => {
      const { x, y } = sprite.at?.(moment) ?? { x: 0, y: 0 }
      if (hasFeet(moment))
        return { x, y: y - 1 }
      const step = printerOn(moment.save, slot)?.job ? WALKS[takeTurns(moment, WALKS.length, 0.11)]! : WALKS[0]!
      return { x: x - 3 + step.x, y: y + step.y }
    },
  }))
}

export const bedroomThings: Sprite[] = [
  {
    name: 'pegs',
    layer: 'floor',
    x: 84,
    feet: -47 + PEGBOARD.height,
    looks: paintPegs,
    now: ({ save }) => pegNames(save),
  },
  {
    // Where the poster was.
    name: 'postcards',
    layer: 'floor',
    x: 1,
    feet: -46 + CORK.height,
    looks: paintCork,
    now: ({ save }) => corkNames(save),
  },
  ...onItsFeet(0),
  ...onItsFeet(1),
  {
    name: 'printer-feet',
    part: 'printer-feet',
    x: 103,
    feet: 17,
    looks: { broken: () => paintPrinterFeet('hard'), soft: () => paintPrinterFeet('soft'), softer: () => paintPrinterFeet('softer') },
    now: moment => hasFeet(moment) ? ['soft', 'softer'][takeTurns(moment, 2, 0.6)]! : 'broken',
  },
  {
    name: 'rattle',
    part: 'printer-feet',
    x: 107,
    feet: 4,
    looks: { one: () => paintRattle(0), two: () => paintRattle(1) },
    now: moment => hasFeet(moment) || !printerOn(moment.save, 0)?.job ? null : ['one', 'two'][takeTurns(moment, 2, 0.22)]!,
  },
  { name: 'screws', x: 92, feet: 9, looks: { plain: paintScrews }, now: ({ save }) => printerOn(save, 1) ? null : 'plain' },
  shelfSprite(145, 19, isInBedroom),
  ...finishSprites(145, 19, isInBedroom),
  {
    name: 'jumpers',
    part: 'shelf-pegs',
    x: 0,
    feet: 130,
    looks: { broken: () => paintJumperCupboard('broken'), folded: () => paintJumperCupboard('folded'), slipping: () => paintJumperCupboard('slipping'), slipped: () => paintJumperCupboard('slipped') },
    now: moment => hasPegs(moment) ? ['folded', 'folded', 'folded', 'slipping', 'slipped', 'slipped'][takeTurns(moment, 6, 0.7)]! : 'broken',
  },
  { name: 'jumpers-out', part: 'shelf-pegs', layer: 'floor', x: 14, feet: 147, looks: { broken: paintJumpersOut }, now: moment => untilMended('shelf-pegs')(moment) === 'broken' ? 'broken' : null },
]
