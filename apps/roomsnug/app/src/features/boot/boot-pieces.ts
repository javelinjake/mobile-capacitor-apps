import type { PackerPiece } from '@ld/game'
import type { Cell } from '@ld/utils/grid/shapes'
import { createElement } from 'react'
import { GOLD, GREEN, GREY, HOT, INK, LILAC, WHITE } from './boot-colours'
import { ItemArt } from './boot-items'

/** The colour of each item's squares. */
const FILLS: Record<string, string> = {
  'football': GREEN,
  'camping-stove': LILAC,
  'wellies': GOLD,
  'cool-box': LILAC,
  'toolbox': GREEN,
  'picnic-basket': HOT,
  'shopping-bags': GOLD,
  'golf-umbrella': LILAC,
  'dog-bed': GOLD,
  'suitcase': LILAC,
  'dog-crate': GOLD,
  'tent': GREEN,
  'golf-bag': GREEN,
  'guitar-case': GOLD,
  'pushchair': LILAC,
  'sun-lounger': HOT,
  'bicycle': GOLD,
  'lawnmower': GREEN,
  'christmas-tree': LILAC,
  'drum-kit': HOT,
  'surfboard': LILAC,
  'deckchair': GREEN,
  'mattress': GOLD,
  'wardrobe': LILAC,
  'paddling-pool': GOLD,
  'rowing-machine': GREEN,
  'sofa': GOLD,
  'trampoline': HOT,
}

/** The squares of something already in the boot when the game starts. */
export const STARTER_FILL = GREY

/** An item as a piece for the packing board. */
export function bootPiece(id: string, cells: readonly Cell[], fill?: string): PackerPiece {
  return { shape: cells, fill: fill ?? FILLS[id] ?? GREY, art: createElement(ItemArt, { id }) }
}

/** The board's colours. */
export const BOARD_COLOURS = { empty: WHITE, above: GREY, line: INK, lid: INK, ok: INK, bad: HOT }
