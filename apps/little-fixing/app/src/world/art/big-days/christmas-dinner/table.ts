import type { Brush } from '../../paint'
import { oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, PLUM, YELLOW } from '../../paint'

/** The table from where you are sitting, and what is on it. */

const CLOTH = { main: '#B8383C', light: '#CF5550', dark: '#8E2A34', runner: '#FFF8EA', holly: '#2B7A58' }

/** From the far edge to the near one, with a runner down the middle of it and the hem over the front. */
export function drawCloth(brush: Brush, width: number, back: number, front: number) {
  box(brush, PLUM, 0, back - 1, width, 1)
  box(brush, CLOTH.main, 0, back, width, front - back)
  box(brush, CLOTH.light, 0, back, width, 1)
  // Creases, from being folded in a drawer since last year.
  for (let x = width % 32 / 2; x < width; x += 32)
    box(brush, CLOTH.dark, Math.round(x), back + 1, 1, front - back - 1)
  const middle = Math.round(back + (front - back) * 0.36)
  box(brush, CLOTH.runner, 0, middle - 4, width, 9)
  box(brush, '#E4DACB', 0, middle + 4, width, 1)
  for (let x = 5; x < width; x += 13) {
    box(brush, CLOTH.holly, x, middle - 1, 4, 2)
    box(brush, CLOTH.holly, x + 1, middle - 2, 2, 4)
    box(brush, CORAL, x + 5, middle, 2, 2)
  }
  box(brush, PLUM, 0, front, width, 1)
  for (let x = 0; x < width; x += 8) {
    box(brush, CLOTH.runner, x, front + 1, 8, 3)
    oval(brush, CLOTH.runner, x, front + 1, 8, 6)
  }
}

export type Dish = (brush: Brush, x: number, base: number) => void

export const sprouts: Dish = (brush, x, base) => {
  for (const [across, up] of [[-6, 6], [-1, 7], [4, 6], [-3, 9], [2, 9]] as const) {
    roundThing(brush, '#58B07A', x + across, base - up, 6, 6)
    box(brush, '#A5DE8C', x + across + 2, base - up + 1, 2, 1)
  }
  roundThing(brush, '#4F8FCB', x - 9, base - 4, 20, 7)
}
export const potatoes: Dish = (brush, x, base) => {
  for (const [across, up] of [[-7, 6], [-2, 7], [3, 6], [-4, 10], [1, 10]] as const) {
    roundThing(brush, '#E0A552', x + across, base - up, 7, 6)
    box(brush, '#FFE08A', x + across + 2, base - up + 1, 3, 1)
  }
  roundThing(brush, CREAM, x - 10, base - 4, 22, 7)
}
export const roast: Dish = (brush, x, base) => {
  roundThing(brush, '#C9CED8', x - 15, base - 4, 31, 9)
  roundThing(brush, '#B0703C', x - 11, base - 13, 22, 14)
  oval(brush, '#D6995E', x - 8, base - 12, 12, 5)
  for (const leg of [-13, 9]) {
    outlined(brush, '#C98A4E', x + leg, base - 8, 6, 6)
    box(brush, '#FFFFFF', leg < 0 ? x + leg - 1 : x + leg + 5, base - 6, 3, 2)
  }
}
export const gravy: Dish = (brush, x, base) => {
  outlined(brush, CREAM, x - 6, base - 6, 12, 8)
  box(brush, PLUM, x + 5, base - 7, 4, 3)
  box(brush, CREAM, x + 5, base - 6, 3, 1)
  box(brush, '#7A4A2A', x - 5, base - 6, 9, 2)
}
export const candle: Dish = (brush, x, base) => {
  roundThing(brush, '#58B07A', x - 6, base - 3, 12, 6)
  outlined(brush, CREAM, x - 2, base - 14, 5, 13)
  box(brush, CORAL, x - 1, base - 18, 3, 3)
  box(brush, YELLOW, x, base - 17, 1, 3)
}
const honey: Dish = (brush, x, base) => {
  outlined(brush, '#F0A92E', x - 5, base - 9, 11, 11)
  box(brush, '#FFE08A', x - 3, base - 7, 2, 6)
  outlined(brush, CORAL, x - 6, base - 12, 13, 4)
}
/** In the order they are put out, from the middle to the ends. */
export const DISHES: readonly Dish[] = [roast, sprouts, candle, potatoes, gravy, honey, candle, sprouts]

/** Your dinner, about half way through it. */
export function drawPlate(brush: Brush, x: number, y: number) {
  roundThing(brush, '#FFFFFF', x - 14, y - 6, 29, 13)
  oval(brush, '#E4DACB', x - 10, y - 4, 21, 9)
  box(brush, '#7A4A2A', x - 6, y - 2, 11, 4)
  roundThing(brush, '#E0A552', x - 7, y - 4, 7, 5)
  roundThing(brush, '#58B07A', x + 1, y - 3, 5, 5)
}

const FLAMES = [[-6, 5], [-2, 9], [2, 11], [5, 6], [0, 7]] as const
/** Sunita’s, as it comes in: on fire, and quite pleased about it. `flicker` is any whole number, and it goes on being on fire. */
export function drawPudding(brush: Brush, x: number, base: number, flicker: number) {
  roundThing(brush, '#FFFFFF', x - 15, base - 4, 31, 10)
  roundThing(brush, '#4A2A2E', x - 10, base - 18, 21, 20)
  oval(brush, '#6B3F3A', x - 7, base - 16, 9, 6)
  for (const [across, up] of [[-5, 7], [2, 10], [5, 5], [-2, 4], [-6, 11]] as const)
    box(brush, '#231A33', x + across, base - up, 2, 2)
  box(brush, CREAM, x - 7, base - 18, 15, 3)
  for (const drip of [-7, -2, 4])
    box(brush, CREAM, x + drip, base - 15, 3, 3)
  box(brush, '#58B07A', x - 4, base - 21, 4, 3)
  box(brush, '#58B07A', x + 2, base - 21, 4, 3)
  box(brush, CORAL, x, base - 21, 2, 3)
  for (const [index, [across, tall]] of FLAMES.entries()) {
    const up = tall + (flicker + index * 2) % 3 - 1
    box(brush, '#4F7BE0', x + across - 1, base - 18 - up, 3, up)
    box(brush, '#9FD3FF', x + across, base - 17 - up, 1, up - 1)
  }
}
