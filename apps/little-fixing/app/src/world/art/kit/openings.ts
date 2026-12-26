import type { Brush } from '../paint'
import { box, CORAL, outlined, PLUM, scatter } from '../paint'
import { asEvergreen, bedNow } from './months'
import { oval, pick, within } from './shapes'
import { snowAlong } from './snow'

/** Windows and doors, to go on a wall. Each is placed by its top left. The `Lit` ones are for `paintLit`: only the glass, shining. */

export type WindowState = 'shut' | 'lit' | 'broken' | 'boarded'

export interface WindowLook {
  /** Frame included. 16 by 15 unless said. */
  width?: number
  height?: number
  /** Panes across and down. 2 by 1 unless said. */
  panes?: [number, number]
  state?: WindowState
  /** The frame. */
  trim?: string
  curtains?: string
  /** Flowers along the bottom, which add 5 below. */
  hasFlowers?: boolean
}

/** A window with its sill: 16 by 17 unless said, the sill one wider at each side. */
export function windowOn(brush: Brush, x: number, y: number, look: WindowLook = {}) {
  const { width = 16, height = 15, state = 'shut', trim = '#FFF3DC', curtains, hasFlowers } = look
  box(brush, trim, x, y, width, height)
  panesOf(x, y, look, (left, top, wide, tall) => {
    box(brush, '#6FA9C9', left, top, wide, tall)
    box(brush, '#A9D6E8', left, top, Math.ceil(wide / 2), Math.ceil(tall / 3))
  })
  if (curtains) {
    for (const side of [x + 2, x + width - 4])
      box(brush, curtains, side, y + 2, 2, height - 6)
  }
  if (state === 'lit')
    windowLit(brush, x, y, look)
  if (state === 'broken')
    smashed(brush, x, y, look)
  if (state === 'boarded') {
    outlined(brush, '#A2784A', x - 1, y + 3, width + 2, 5)
    outlined(brush, '#B98F5A', x, y + height - 7, width + 1, 5)
  }
  box(brush, '#D8C9AC', x - 1, y + height, width + 2, 2)
  box(brush, 'rgba(32, 18, 58, 0.2)', x - 1, y + height + 2, width + 2, 1)
  if (hasFlowers)
    flowerBox(brush, x - 1, y + height - 2, width + 2)
}

function panesOf(x: number, y: number, { width = 16, height = 15, panes = [2, 1] }: WindowLook, put: (x: number, y: number, width: number, height: number, index: number) => void) {
  const [across, down] = panes
  // One bar between panes, two in the middle of a plain pair, and 2 of frame all round.
  const bar = across * down <= 2 ? 2 : 1
  const wide = (width - 4 - bar * (across - 1)) / across
  const tall = (height - 4 - bar * (down - 1)) / down
  for (let row = 0; row < down; row++) {
    for (let column = 0; column < across; column++) {
      const left = Math.round(column * (wide + bar))
      const top = Math.round(row * (tall + bar))
      put(x + 2 + left, y + 2 + top, Math.round((column + 1) * wide + column * bar) - left, Math.round((row + 1) * tall + row * bar) - top, row * across + column)
    }
  }
}

/** The same window with somebody in, for `paintLit`. Give it the same look as the window. */
export function windowLit(brush: Brush, x: number, y: number, look: WindowLook = {}) {
  const { width = 16, height = 15, curtains } = look
  panesOf(x, y, look, (left, top, wide, tall) => {
    box(brush, '#FFD98A', left, top, wide, tall)
    box(brush, '#FFF3C4', left, top, Math.ceil(wide / 2), Math.ceil(tall / 3))
  })
  if (curtains) {
    for (const side of [x + 2, x + width - 4])
      box(brush, '#F0A05A', side, y + 2, 2, height - 6)
  }
}

/** Some panes are out, and some have a star in them. */
function smashed(brush: Brush, x: number, y: number, look: WindowLook) {
  panesOf(x, y, look, (left, top, wide, tall, index) => {
    const roll = scatter(index, x, 191)
    if (index > 0 && roll > 0.42)
      return
    box(brush, '#33284A', left, top, wide, tall)
    if (wide < 6)
      return
    // What is left of the glass, round the edge.
    box(brush, '#A9D6E8', left, top, Math.ceil(wide / 2), 1)
    box(brush, '#A9D6E8', left, top, 1, Math.ceil(tall / 2))
    box(brush, '#6FA9C9', left + wide - 1, top + Math.floor(tall / 2), 1, Math.ceil(tall / 2))
    box(brush, '#6FA9C9', left + Math.floor(wide / 2), top + tall - 2, Math.ceil(wide / 2), 2)
  })
}

const PETALS = [CORAL, '#FFE08A', '#FFFFFF']

/** 7 tall, to go along a sill. */
export function flowerBox(brush: Brush, x: number, y: number, width: number) {
  asEvergreen(() => {
    box(brush, '#48B06E', x + 1, y, width - 2, 3)
    box(brush, '#2F8A57', x + 1, y + 2, width - 2, 1)
  })
  const petals = bedNow(PETALS) ?? []
  for (let petal = 0; petals.length > 0 && petal * 3 < width - 3; petal++)
    box(brush, petals[petal % petals.length]!, x + 2 + petal * 3, y - 1 + (petal % 2), 2, 2)
  box(brush, '#8A5A3C', x, y + 3, width, 3)
  box(brush, '#6E4530', x, y + 6, width, 1)
  snowAlong(brush, x + 1, y + 1, width - 2, 1)
}

export interface ShopWindowLook {
  /** Its paint. */
  frame?: string
  height?: number
  state?: WindowState | 'whitewashed'
  /** What is on show. It is given the left and the floor of the window, and how wide it is. */
  goods?: (brush: Brush, x: number, floor: number, width: number) => void
}

/** Glass from knee height to over your head, with a deep frame: any width, 28 tall. */
export function shopWindow(brush: Brush, x: number, y: number, width: number, { frame = '#5B3426', height = 28, state = 'shut', goods }: ShopWindowLook = {}) {
  outlined(brush, frame, x, y, width, height)
  const [glassX, glassY, wide, tall] = [x + 3, y + 3, width - 6, height - 7]
  box(brush, state === 'lit' ? '#FFD98A' : '#7FB4CE', glassX, glassY, wide, tall)
  box(brush, state === 'lit' ? '#FFE9B0' : '#5C93B3', glassX, glassY + tall - 6, wide, 6)
  within(brush, glassX, glassY, wide, tall, () => {
    if (state !== 'whitewashed')
      goods?.(brush, glassX, glassY + tall, wide)
    // The sky, on a slant across the glass.
    for (let row = 0; row < tall; row++) {
      box(brush, 'rgba(255, 255, 255, 0.28)', glassX + 12 - Math.floor(row / 2), glassY + row, 6, 1)
      box(brush, 'rgba(255, 255, 255, 0.28)', glassX + 21 - Math.floor(row / 2), glassY + row, 2, 1)
    }
    if (state === 'whitewashed') {
      for (let blot = 0; blot < wide / 4; blot++)
        oval(brush, pick(['#E8EEF0', '#D9E3E8', '#F4F7F7'], blot, x, 193), glassX - 4 + blot * 4, glassY + 2 + Math.floor(scatter(blot, y, 194) * (tall - 9)), 11, 7)
    }
    if (state === 'broken') {
      const middle = glassX + Math.floor(wide * 0.6)
      box(brush, '#33284A', middle - 4, glassY + 6, 8, 7)
      for (const [reachX, reachY] of [[-9, -5], [9, -6], [-8, 7], [10, 6], [0, -9], [2, 10]] as const) {
        for (let step = 0; step <= 6; step++)
          box(brush, '#EAF8FA', middle + Math.round(reachX * step / 6), glassY + 9 + Math.round(reachY * step / 6), 1, 1)
      }
      box(brush, '#33284A', middle - 3, glassY + 7, 6, 5)
    }
  })
  // A bar down the middle of a wide one.
  if (width > 46)
    box(brush, frame, x + Math.floor(width / 2) - 1, y + 2, 2, height - 5)
  box(brush, 'rgba(255, 255, 255, 0.22)', x + 1, y + 1, width - 2, 1)
  box(brush, 'rgba(32, 18, 58, 0.28)', x + 1, y + height - 3, width - 2, 2)
}

/** The shop window after dark, for `paintLit`: the same x, y and width. `hidden` is how much of its top an awning covers. */
export function shopWindowLit(brush: Brush, x: number, y: number, width: number, { height = 28, frame = '#5B3426', goods }: ShopWindowLook = {}, hidden = 3) {
  const floor = y + height - 4
  const top = y + Math.max(3, hidden)
  within(brush, x + 3, top, width - 6, floor - top, () => {
    box(brush, '#FFD98A', x + 3, top, width - 6, floor - top)
    box(brush, '#FFF3C4', x + 3, top, width - 6, 5)
    goods?.(brush, x + 3, floor, width - 6)
    if (width > 46)
      box(brush, frame, x + Math.floor(width / 2) - 1, top, 2, floor - top)
  })
}

export interface DoorLook {
  /** The front door’s own colour. */
  colour?: string
  state?: 'shut' | 'open'
  /** A pane of glass in the top half, for a shop or a café. */
  isGlazed?: boolean
  /** `flap` is a brass letterbox, `gap` is the hole where one was. */
  letterbox?: 'flap' | 'gap'
  trim?: string
}

export const DOOR = { width: 20, height: 28 }

/** A front door in its frame, 20 by 28 and the doorway in it 16 wide. The bottom of it is the ground. */
export function door(brush: Brush, x: number, y: number, { colour = '#F2B53A', state = 'shut', isGlazed, letterbox: slot, trim = '#FFF3DC' }: DoorLook = {}) {
  box(brush, trim, x, y, 20, 28)
  box(brush, 'rgba(32, 18, 58, 0.2)', x + 19, y + 1, 1, 27)
  if (state === 'open') {
    box(brush, '#3A2A4A', x + 2, y + 2, 16, 26)
    box(brush, '#6E4530', x + 2, y + 22, 16, 6)
    box(brush, '#8A5A3C', x + 2, y + 22, 16, 1)
    // The door itself, swung in and seen edge on.
    box(brush, colour, x + 2, y + 2, 4, 25)
    box(brush, 'rgba(32, 18, 58, 0.3)', x + 5, y + 2, 1, 25)
    return
  }
  box(brush, colour, x + 2, y + 2, 16, 26)
  box(brush, 'rgba(255, 255, 255, 0.22)', x + 2, y + 2, 16, 2)
  box(brush, 'rgba(255, 255, 255, 0.22)', x + 2, y + 2, 1, 25)
  if (isGlazed) {
    box(brush, '#6FA9C9', x + 5, y + 5, 10, 11)
    box(brush, '#A9D6E8', x + 5, y + 5, 5, 4)
  }
  else {
    for (const panel of [x + 5, x + 11])
      box(brush, 'rgba(32, 18, 58, 0.24)', panel, y + 6, 4, 7)
    if (!slot) {
      for (const panel of [x + 5, x + 11])
        box(brush, 'rgba(32, 18, 58, 0.24)', panel, y + 19, 4, 5)
    }
  }
  if (slot)
    letterbox(brush, x + 5, y + 17, slot)
  box(brush, '#FFE08A', x + 15, y + 15, 2, 2)
  box(brush, 'rgba(32, 18, 58, 0.3)', x + 2, y + 26, 16, 2)
}

/** The glass of a glazed door, for `paintLit`. */
export function doorLit(brush: Brush, x: number, y: number) {
  box(brush, '#FFD98A', x + 5, y + 5, 10, 11)
  box(brush, '#FFF3C4', x + 5, y + 5, 5, 4)
}

/** A letterbox, 10 by 5: with its flap, or without. */
export function letterbox(brush: Brush, x: number, y: number, state: 'flap' | 'gap') {
  box(brush, state === 'flap' ? '#F2C14E' : '#C98622', x, y, 10, 5)
  box(brush, state === 'flap' ? '#FFE08A' : PLUM, x + 1, y + 1, 8, state === 'flap' ? 1 : 3)
  box(brush, state === 'flap' ? '#8A5A1C' : PLUM, x + 2, y + 3, 6, 1)
}
