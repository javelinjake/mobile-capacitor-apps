import type { Brush } from '../paint'
import type { Ground } from './ground'
import { box, scatter } from '../paint'
import { puddlesNow } from './months'
import { line, oval, pick, sprinkle, stones, within } from './shapes'

/** What you walk on in the street and by the rails. Each fills a box, any size, and meets the next one with no seam. */

const FLAG = { width: 20, height: 13 }

/** Flagstones, 20 by 13, laid like bricks: the street’s, and the station’s platform. Quiet, so that what stands on it shows up. */
export const pavement: Ground = (brush, x, y, width, height) => {
  stones(brush, x, y, width, height, FLAG, { gap: '#B9ADA0', faces: ['#CFC4B8', '#CFC4B8', '#CFC4B8', '#D5CBC0', '#CABEB1'] }, 101)
  within(brush, x, y, width, height, () => {
    for (let row = Math.floor(y / FLAG.height); row * FLAG.height < y + height; row++) {
      const start = row % 2 === 0 ? 0 : FLAG.width / 2
      for (let column = Math.floor((x - start) / FLAG.width); column * FLAG.width + start < x + width; column++) {
        const left = column * FLAG.width + start
        const top = row * FLAG.height
        const roll = scatter(column, row, 102)
        if (roll < 0.06)
          crack(brush, left, top, column + row * 7)
        else if (roll < 0.2)
          box(brush, '#C2B6A9', left + 4 + Math.floor(roll * 40), top + 4, 5, 1)
        else if (roll < 0.28)
          weed(brush, left, top + 8)
        else if (roll > 0.8)
          box(brush, '#DAD1C6', left + 2, top + 2, 6, 1)
      }
    }
  })
}

function weed(brush: Brush, x: number, y: number) {
  box(brush, '#7FB26B', x, y, 1, 4)
  box(brush, '#7FB26B', x + 1, y + 2, 1, 2)
}

/** Where a platform stops: its cream line and the drop to the rails, 13 tall. `ballast` goes under it. */
export function platformEdge(brush: Brush, x: number, y: number, width: number) {
  box(brush, '#FFF3DC', x, y, width, 4)
  box(brush, '#8E8598', x, y + 4, width, 9)
  box(brush, '#6F677B', x, y + 4, width, 1)
  for (let joint = Math.ceil(x / 28) * 28; joint < x + width; joint += 28)
    box(brush, '#7D748C', joint, y + 5, 1, 8)
}

/** Across a slab, from one side to somewhere in the middle, and never the same twice. */
function crack(brush: Brush, x: number, y: number, seed: number) {
  let down = 3 + Math.floor(scatter(seed, 1, 103) * 6)
  for (let across = 1; across < 7 + scatter(seed, 2, 103) * 9; across++) {
    down = Math.min(11, Math.max(2, down + pick([-1, 0, 0, 1], seed, across, 104)))
    box(brush, '#B9ADA0', x + across, y + down, 1, 1)
  }
}

/** The edge of the pavement: 4 tall, with the road below it. Above a road only. */
export function kerb(brush: Brush, x: number, y: number, width: number) {
  box(brush, '#EFE7DB', x, y, width, 1)
  box(brush, '#C9BDAE', x, y + 1, width, 1)
  box(brush, '#A89C8C', x, y + 2, width, 2)
  for (let joint = Math.ceil(x / 24) * 24; joint < x + width; joint += 24)
    box(brush, '#938776', joint, y + 1, 1, 3)
}

/** The lane: grey cobbles, 10 by 5. */
export const cobbles: Ground = (brush, x, y, width, height) =>
  stones(brush, x, y, width, height, { width: 10, height: 5 }, { gap: '#6F697C', faces: ['#837D90', '#837D90', '#8C8698'] }, 107)

/** The same after rain: darker, with a shine along the top of some. */
export const wetCobbles: Ground = (brush, x, y, width, height) => {
  stones(brush, x, y, width, height, { width: 10, height: 5 }, { gap: '#57536B', faces: ['#706C84', '#706C84', '#787590', '#696680'] }, 107)
  within(brush, x, y, width, height, () => {
    for (let row = Math.floor(y / 5); row * 5 < y + height; row++) {
      for (let column = Math.floor(x / 10) - 1; column * 10 < x + width; column++) {
        const roll = scatter(column, row, 109)
        const left = column * 10 + (row % 2 === 0 ? 0 : 5)
        if (roll < 0.34)
          box(brush, roll < 0.1 ? '#C3CFE0' : '#9BA0BA', left + 1 + Math.floor(roll * 9), row * 5, roll < 0.1 ? 2 : 4, 1)
      }
    }
  })
}

/** The shade under one kerb and the light along the other, 2 pixels each: put it on a road that has pavement above and below. */
export function roadEdges(brush: Brush, x: number, y: number, width: number, height: number) {
  box(brush, '#6F697C', x, y, width, 2)
  box(brush, '#9A92A4', x, y + height - 2, width, 2)
}

/** Lying water with the sky in it. Best about 26 by 9. */
export function puddle(brush: Brush, x: number, y: number, width: number, height: number) {
  const lying = puddlesNow()
  if (lying === 'none')
    return
  if (lying === 'ice')
    return ice(brush, x, y, width, height)
  puddleShape(brush, '#4E4B63', x, y, width, height)
  puddleShape(brush, '#6E86A8', x + 1, y + 1, width - 2, height - 2)
  puddleShape(brush, '#8FAAC8', x + 3, y + 1, width - 8, height - 4)
  box(brush, '#E3EFF7', x + Math.floor(width * 0.3), y + 2, Math.floor(width * 0.24), 1)
  box(brush, '#B9CEE2', x + Math.floor(width * 0.52), y + height - 4, Math.floor(width * 0.2), 1)
}

/** Frozen, with a white rim and a crack in it where somebody could not leave it alone. */
function ice(brush: Brush, x: number, y: number, width: number, height: number) {
  puddleShape(brush, '#EAF3F9', x, y, width, height)
  puddleShape(brush, '#A9C6DA', x + 1, y + 1, width - 2, height - 2)
  puddleShape(brush, '#CBE1ED', x + 3, y + 1, width - 8, height - 4)
  const [left, middle] = [x + Math.floor(width * 0.35), y + Math.floor(height * 0.45)]
  line(brush, '#7F9FB8', left, middle, left + 7, middle - 2)
  line(brush, '#7F9FB8', left, middle, left - 4, middle + 2)
  line(brush, '#7F9FB8', left, middle, left + 5, middle + 3)
}

/** Three ovals run together, so no puddle is quite round. */
function puddleShape(brush: Brush, colour: string, x: number, y: number, width: number, height: number) {
  if (height < 3 || width < 6)
    return
  oval(brush, colour, x + Math.round(width * 0.12), y, Math.round(width * 0.68), height)
  oval(brush, colour, x, y + Math.round(height * 0.3), Math.round(width * 0.5), Math.max(2, Math.round(height * 0.5)))
  oval(brush, colour, x + Math.round(width * 0.5), y + Math.round(height * 0.2), width - Math.round(width * 0.5), Math.max(2, Math.round(height * 0.6)))
}

/** The lamp in a puddle, for `paintLit`: call it with the puddle’s own numbers. */
export function puddleLit(brush: Brush, x: number, y: number, width: number, height: number) {
  const middle = x + Math.floor(width * 0.42)
  for (let row = 1; row < height - 1; row++) {
    const wide = Math.max(2, Math.floor(width * (row % 2 === 0 ? 0.3 : 0.18)))
    box(brush, row % 2 === 0 ? '#FFD98A' : '#FFF3C4', middle - Math.floor(wide / 2) + (row % 3) - 1, y + row, wide, 1)
  }
}

/** From the top of one rail to the top of the other. A line is 14 across altogether. */
export const TRAM_GAUGE = 11

/** Tram rails along a street, 14 tall. y is the top of the first. */
export function tramAlong(brush: Brush, x: number, y: number, width: number) {
  for (const rail of [y, y + TRAM_GAUGE]) {
    box(brush, '#C9CED8', x, rail, width, 1)
    box(brush, '#5F5A6E', x, rail + 1, width, 2)
  }
}

/** Tram rails up and down, 14 wide. x is the left of the first. */
export function tramDown(brush: Brush, x: number, y: number, height: number) {
  for (const rail of [x, x + TRAM_GAUGE]) {
    box(brush, '#C9CED8', rail, y, 1, height)
    box(brush, '#5F5A6E', rail + 1, y, 2, height)
  }
}

/** How far a corner goes, each way. */
export const TRAM_CORNER = 59

/**
 * A bend between the two, in a box 62 by 62 from its top left. `left-down` joins rails from the left to rails going down:
 * the ones along start at y, the ones down at x + 48 and y + 59. `right-down`: along at y, down at x. `left-up`: along at
 * y + 48, down at x + 48. `right-up`: along at y + 48, down at x.
 */
export function tramCorner(brush: Brush, x: number, y: number, turn: 'left-down' | 'right-down' | 'left-up' | 'right-up') {
  const isLeft = turn.startsWith('left')
  const isDown = turn.endsWith('down')
  const points: [number, number][] = []
  for (const reach of [TRAM_CORNER, TRAM_CORNER - TRAM_GAUGE]) {
    for (let step = 0; step <= 240; step++) {
      const angle = step / 240 * Math.PI / 2
      const across = Math.round(reach * Math.sin(angle))
      const down = Math.round(reach * Math.cos(angle))
      points.push([isLeft ? x + across : x + TRAM_CORNER - across, isDown ? y + TRAM_CORNER - down : y + down])
    }
  }
  // The groove first, then the shine over all of it.
  for (const [railX, railY] of points) {
    box(brush, '#5F5A6E', railX, railY + 1, 1, 2)
    box(brush, '#5F5A6E', railX + 1, railY, 2, 1)
  }
  for (const [railX, railY] of points)
    box(brush, '#C9CED8', railX, railY, 1, 1)
}

/** The stones railways lie on. */
export const ballast: Ground = (brush, x, y, width, height) => {
  within(brush, x, y, width, height, () => {
    box(brush, '#6B6378', x, y, width, height)
    sprinkle(x, y, width, height, { every: 8, chance: 0.9, salt: 111 }, (spotX, spotY, roll) => box(brush, roll < 0.5 ? '#5A5368' : '#7D748C', spotX, spotY, 2, 2))
  })
}

/** A railway line along, 22 tall, to lie on ballast: sleepers 14 apart, and the rails 4 and 16 down. */
export function railway(brush: Brush, x: number, y: number, width: number) {
  within(brush, x, y, width, 22, () => {
    for (let sleeper = Math.floor(x / 14) * 14; sleeper < x + width; sleeper += 14) {
      box(brush, '#5B3F2F', sleeper, y, 8, 22)
      box(brush, '#6E4F3C', sleeper, y, 8, 1)
      box(brush, '#4A3226', sleeper + 7, y + 1, 1, 21)
    }
    for (const rail of [y + 4, y + 16]) {
      box(brush, '#C9CED8', x, rail, width, 2)
      box(brush, '#4A4358', x, rail + 2, width, 1)
    }
  })
}

/** The old works’ yard: bricks in twos, one pair along and the next pair down. */
export const brickYard: Ground = (brush, x, y, width, height) => {
  const faces = ['#AC8880', '#AC8880', '#AC8880', '#B39087', '#A47F78']
  within(brush, x, y, width, height, () => {
    box(brush, '#93706B', x, y, width, height)
    for (let row = Math.floor(y / 8); row * 8 < y + height; row++) {
      for (let column = Math.floor(x / 8); column * 8 < x + width; column++) {
        const isAlong = (row + column) % 2 === 0
        for (const half of [0, 1]) {
          const face = pick(faces, column * 2 + half, row, 121)
          if (isAlong)
            box(brush, face, column * 8, row * 8 + half * 4, 7, 3)
          else
            box(brush, face, column * 8 + half * 4, row * 8, 3, 7)
        }
        const roll = scatter(column, row, 123)
        if (roll < 0.06)
          box(brush, '#7FB26B', column * 8 + 7, row * 8 + 2, 1, 4)
        else if (roll < 0.1)
          box(brush, '#7FB26B', column * 8 + 1, row * 8 + 7, 4, 1)
      }
    }
  })
}

const STEP_TONES = {
  stone: { tread: '#D9CFC0', light: '#EFE7DB', riser: '#A89C8C', dark: '#8C8070' },
  timber: { tread: '#D9C298', light: '#E8D3A6', riser: '#8A5A3C', dark: '#6E4530' },
}

/** Steps up a slope, going up the screen, 8 pixels each. Best a multiple of 8 tall. */
export function steps(brush: Brush, x: number, y: number, width: number, height: number, kind: 'stone' | 'timber' = 'stone') {
  const { tread, light, riser, dark } = STEP_TONES[kind]
  within(brush, x, y, width, height, () => {
    for (let top = y; top < y + height; top += 8) {
      box(brush, tread, x, top, width, 5)
      box(brush, light, x, top, width, 1)
      box(brush, riser, x, top + 5, width, 2)
      box(brush, dark, x, top + 7, width, 1)
      if (kind === 'stone')
        box(brush, riser, x + Math.floor(width * (0.25 + scatter(top, x, 127) * 0.5)), top + 1, 1, 4)
    }
    box(brush, dark, x, y, 1, height)
    box(brush, dark, x + width - 1, y, 1, height)
  })
}
