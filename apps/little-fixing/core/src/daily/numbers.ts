import type { Item } from '../rules/items'
import numbers from './numbers.json'

/**
 * Everything about the puzzle of the day that a designer might change. Days are counted from `firstDate`, which only
 * decides which kind comes on which day. A plate is one of `sides` squares along. Its pieces are up to `longestSide` along,
 * take up no more than `biggestPiece` squares, and the thickest of them is as `thickest` says. `handedOverTurned` out of 100
 * are standing up when you get them, there are never more than `mostSquaresOver` squares left empty, and `tries` is only
 * there so that nothing can go round for ever. No board can be done with less than the `fewest` gears. One drawing in `halfEvery` has half of it gone, and not a number. One puzzle in `finishEvery` leaves a finish in the tin, and one in `tinEvery` a tin for the stall.
 */
export const { firstDate: FIRST_DATE, plate: PLATES, gears: GEARS, halfEvery: HALF_EVERY, finishEvery: FINISH_EVERY, tinEvery: TIN_EVERY } = numbers

/** Something nobody can name. It is only ever found and sold: no printer makes one, so nobody can order it. */
export const ODD_TIN: Item = { ...numbers.tin as Pick<Item, 'id' | 'name' | 'plastic' | 'sells'>, minutes: 0, big: false }
