import type { Rgb } from '../../kit/glow'
import type { Brush } from '../../paint'
import { addLight, byPixel, dotAt, paintGlow, rgbOf } from '../../kit/glow'
import { box, CREAM, picture, scatter } from '../../paint'

/** The whole village from the top of the hill, about as big as a tray, with everything in it that you ever mended lit up. */

const SKY: readonly Rgb[] = ['#0B0E2C', '#10153C', '#161C4C', '#1D255E', '#263070'].map(rgbOf)
const SEA: readonly Rgb[] = ['#1D2A62', '#182356', '#131C4A'].map(rgbOf)

export interface Below {
  width: number
  height: number
  /** Where the sky stops, where the land starts, and where the top of the hill does. */
  horizon: number
  shore: number
  brow: number
  /** The lamp at the top of the lighthouse. */
  lamp: { x: number, y: number }
}

export function planBelow(width: number, height: number): Below {
  const brow = height - 36
  const horizon = Math.round(brow * 0.42)
  const shore = Math.round(horizon + (brow - horizon) * 0.3)
  return { width, height, horizon, shore, brow, lamp: { x: Math.round(width * 0.79), y: shore - 37 } }
}

/** Where the water stops. The harbour is a bite out of it, and the land runs out to the lighthouse beyond. */
function edgeOf({ width, shore }: Below, x: number): number {
  const across = x / width
  const bay = Math.exp(-(((across - 0.52) / 0.13) ** 2)) * 13
  const point = Math.exp(-(((across - 0.8) / 0.11) ** 2)) * 9
  return Math.round(shore + bay - point + 2 * Math.sin(across * 17))
}

function paintSkyAndSea({ width, height, horizon, shore }: Below): HTMLCanvasElement {
  return byPixel(width, height, (x, y) => {
    const isSky = y < horizon
    const [bands, through] = isSky ? [SKY, y / horizon] : [SEA, (y - horizon) / (shore + 20 - horizon)]
    const band = bands[Math.max(0, Math.min(bands.length - 1, Math.floor(through * bands.length - 0.5 + dotAt(x, y))))]!
    return [...band, 255] as [number, number, number, number]
  })
}

function paintStars(brush: Brush, { width, horizon }: Below) {
  for (let dust = 0; dust < width * 3; dust++) {
    const along = scatter(dust, 4, 991)
    const off = (scatter(dust, 5, 991) + scatter(dust, 6, 991) + scatter(dust, 7, 991) - 1.5) * horizon * 0.3
    const y = Math.floor(horizon * (0.12 + along * 0.62) + off)
    if (y < horizon - 2)
      box(brush, scatter(dust, 8, 991) < 0.18 ? '#6A72B4' : '#2C3676', Math.floor(along * width), y, 1, 1)
  }
  for (let star = 0; star < width * horizon / 95; star++)
    box(brush, ['#5A64A8', '#9AA4DC', '#D8DCFF', CREAM][Math.floor(scatter(star, 3, 992) * 4)]!, Math.floor(scatter(star, 1, 992) * width), Math.floor(scatter(star, 2, 992) * (horizon - 3)), 1, 1)
}

/** One house from above and behind: mostly roof, and a wall with somebody in. */
function house(brush: Brush, x: number, foot: number, wide: number, tall: number, salt: number) {
  const roof = ['#3A2C58', '#2C3468', '#472E50', '#2A4058'][Math.floor(scatter(salt, 1, 1001) * 4)]!
  const wall = ['#4A4478', '#5A4870', '#404C80'][Math.floor(scatter(salt, 2, 1001) * 3)]!
  const deep = Math.max(4, Math.round(tall * 0.5))
  box(brush, wall, x, foot - tall + deep, wide, tall - deep)
  for (let row = 0; row < deep; row++)
    box(brush, roof, x - 1 + Math.max(0, 2 - row), foot - tall + row, wide + 2 - Math.max(0, 2 - row) * 2, 1)
  box(brush, '#6C68A8', x + 1, foot - tall, wide - 2, 1)
  box(brush, roof, x + 2, foot - tall - 3, 2, 4)
  for (let pane = x + 2; pane < x + wide - 2; pane += 4) {
    if (scatter(pane, salt, 1002) < 0.75)
      box(brush, '#FFD98A', pane, foot - tall + deep + 2, 2, 2)
  }
}

function wheel(brush: Brush, x: number, y: number, reach: number) {
  for (let spoke = 0; spoke < 8; spoke++) {
    const turn = spoke / 8 * Math.PI * 2 + 0.2
    for (let out = 1; out < reach; out++)
      box(brush, '#4A4478', Math.round(x + Math.cos(turn) * out), Math.round(y + Math.sin(turn) * out), 1, 1)
  }
  for (let bulb = 0; bulb < 26; bulb++) {
    const turn = bulb / 26 * Math.PI * 2
    box(brush, ['#FFC458', '#FF9A86', '#8FD6CC', '#F6A8C6'][bulb % 4]!, Math.round(x + Math.cos(turn) * reach), Math.round(y + Math.sin(turn) * reach), 1, 1)
  }
  for (let row = 0; row < reach + 3; row++) {
    box(brush, '#5A548C', x - Math.round(row * 0.45), y + row, 1, 1)
    box(brush, '#5A548C', x + Math.round(row * 0.45), y + row, 1, 1)
  }
}

/** Out over the water on legs, with every bulb there is. */
function pier(brush: Brush, below: Below) {
  const deck = below.shore - 3
  const [from, to] = [Math.round(below.width * 0.05), Math.round(below.width * 0.33)]
  box(brush, '#3A366C', from, deck, to - from + 6, 3)
  for (let leg = from + 2; leg < to; leg += 6)
    box(brush, '#2A2858', leg, deck + 3, 1, 5)
  const reach = Math.min(15, Math.round(below.shore * 0.2))
  const middle = Math.round((from + to) / 2) + 4
  addLight(brush, paintGlow(reach + 10, reach + 8, '#FF9A86', 0.32), middle, deck - reach)
  wheel(brush, middle, deck - reach - 2, reach)
  box(brush, '#4A4478', from + 4, deck - 7, 9, 7)
  box(brush, '#FFC458', from + 6, deck - 5, 5, 3)
  box(brush, '#4A4478', to - 7, deck - 6, 8, 6)
  box(brush, '#F6A8C6', to - 5, deck - 4, 4, 2)
  for (let bulb = from; bulb < to + 6; bulb += 3)
    box(brush, '#FFE7A6', bulb, deck - 1, 1, 1)
  // All of it again in the water, broken up.
  for (let row = 0; row < 9; row++) {
    for (let bulb = from; bulb < to; bulb += 4) {
      if (scatter(bulb, row, 1011) < 0.4)
        box(brush, ['#C08A4A', '#A8607A', '#4E8C98'][(bulb + row) % 3]!, bulb + row % 3, deck + 5 + row, 2, 1)
    }
  }
}

/** The harbour wall, with a crane on it and a boat or two, and what stands at the end. */
function harbour(brush: Brush, below: Below, isLit: boolean) {
  const { width, shore, lamp } = below
  const wall = shore + 9
  box(brush, '#4A4A80', Math.round(width * 0.44), wall, Math.round(width * 0.17), 2)
  for (const [across, down] of [[0.47, -3], [0.53, -6], [0.57, -2]] as const) {
    const x = Math.round(width * across)
    box(brush, '#2E2C5C', x, wall + down, 7, 2)
    box(brush, '#6C68A8', x + 3, wall + down - 6, 1, 6)
    box(brush, '#FFE7A6', x + 3, wall + down - 7, 1, 1)
  }
  const crane = Math.round(width * 0.6)
  box(brush, '#6A5A7C', crane, wall - 12, 2, 13)
  box(brush, '#6A5A7C', crane - 8, wall - 13, 15, 2)
  box(brush, '#FFC458', crane - 1, wall - 9, 2, 2)
  lighthouse(brush, lamp.x, lamp.y, isLit)
}

function lighthouse(brush: Brush, x: number, y: number, isLit: boolean) {
  for (let row = 0; row < 32; row++) {
    const half = 3 + Math.floor(row / 11)
    box(brush, Math.floor(row / 7) % 2 === 0 ? '#C25A60' : '#C9C2DC', x - half, y + 5 + row, half * 2, 1)
    box(brush, Math.floor(row / 7) % 2 === 0 ? '#8C3E54' : '#8E88B4', x + half - 2, y + 5 + row, 2, 1)
  }
  box(brush, '#1A1640', x - 5, y + 4, 10, 2)
  box(brush, isLit ? '#FFFFFF' : '#26305E', x - 3, y - 2, 6, 6)
  box(brush, '#1A1640', x - 3, y - 2, 1, 6)
  box(brush, '#1A1640', x + 2, y - 2, 1, 6)
  box(brush, '#1A1640', x - 4, y - 4, 8, 2)
  box(brush, '#1A1640', x - 1, y - 6, 2, 2)
}

/** The tram with everybody’s lights on, a train that is going nowhere tonight, and beds of candles. */
function theRest(brush: Brush, { width, shore, brow }: Below) {
  const street = Math.round(shore + (brow - shore) * 0.5)
  const [tram, train] = [Math.round(width * 0.5), Math.round(width * 0.03)]
  box(brush, '#2A2858', 0, street + 1, width, 1)
  box(brush, '#3F7A78', tram, street - 6, 17, 7)
  box(brush, '#C9C2DC', tram, street - 7, 17, 2)
  for (let pane = 0; pane < 5; pane++)
    box(brush, '#FFE7A6', tram + 1 + pane * 3, street - 4, 2, 2)
  const line = Math.round(shore + (brow - shore) * 0.78)
  box(brush, '#4A4478', train, line + 1, Math.round(width * 0.3), 1)
  for (let coach = 0; coach < 3; coach++) {
    box(brush, coach === 0 ? '#5A3A60' : '#8C3E54', train + coach * 15, line - 6, 14, 7)
    for (let pane = 0; pane < 4; pane++)
      box(brush, '#FFE7A6', train + coach * 15 + 1 + pane * 3, line - 4, 2, 2)
  }
  const beds = Math.round(width * 0.66)
  for (let row = 0; row < 3; row++) {
    for (let candle = 0; candle < 9; candle++) {
      box(brush, '#263E50', beds + candle * 6 + row * 2, brow - 20 + row * 6, 5, 2)
      box(brush, scatter(candle, row, 1021) < 0.7 ? '#FFC870' : '#263E50', beds + 2 + candle * 6 + row * 2, brow - 21 + row * 6, 1, 1)
    }
  }
}

export function paintBelow(below: Below, isLit: boolean): HTMLCanvasElement {
  const { width, height, shore, brow } = below
  return picture(width, height, (brush) => {
    brush.drawImage(paintSkyAndSea(below), 0, 0)
    paintStars(brush, below)
    for (let wave = 0; wave < width * 0.8; wave++) {
      const y = below.horizon + 2 + Math.floor(scatter(wave, 2, 1031) * (shore + 14 - below.horizon))
      box(brush, wave % 7 === 0 ? '#5A6CB0' : '#2C3C7E', Math.floor(scatter(wave, 1, 1031) * width), y, 2 + Math.floor((y - below.horizon) / 9), 1)
    }
    pier(brush, below)
    for (let x = 0; x < width; x++) {
      const edge = edgeOf(below, x)
      box(brush, '#4E5284', x, edge, 1, 2)
      box(brush, '#1E2C54', x, edge + 2, 1, height)
      box(brush, '#1A2648', x, Math.round(edge + 2 + (brow - edge) * 0.55 + 3 * Math.sin(x / 19)), 1, height)
    }
    harbour(brush, below, isLit)
    // Nearer is bigger, and hides a bit more of what is behind it.
    const deep = brow - shore
    const streets = Math.max(3, Math.round(deep / 24))
    for (let row = 0; row < streets; row++) {
      const through = row / (streets - 1)
      const [down, wide, tall] = [0.3 + through * 0.42, 9 + Math.round(through * 4), 9 + Math.round(through * 4)]
      const isLast = row === streets - 1
      for (let at = 0, x = row * 5 - 3; x < width; at++) {
        const roll = scatter(at, row, 1041)
        const across = wide + Math.floor(roll * 5)
        const isRoad = Math.abs(x / width - (0.55 - through * 0.04)) < 0.07 || (row === 0 && x / width > 0.4 && x / width < 0.66) || (isLast && (x / width < 0.36 || x / width > 0.6))
        if (!isRoad && roll > 0.12)
          house(brush, x, Math.round(shore + deep * down + 6 * Math.sin((x / width) * 3) + scatter(at, row, 1042) * 3), across, tall, at * 7 + row)
        x += across + 2 + Math.floor(scatter(at, row, 1043) * 5)
      }
    }
    theRest(brush, below)
  })
}

/** Somewhere for each thing you have mended: on the land, and never two in the same place. */
export function lightsFor(below: Below, many: number): { x: number, y: number }[] {
  const { width, brow } = below
  const spots: { x: number, y: number }[] = []
  for (let tries = 0; spots.length < many && tries < many * 12; tries++) {
    const x = 4 + Math.floor(scatter(tries, 1, 1051) * (width - 8))
    const top = edgeOf(below, x) + 5
    const y = top + Math.floor(scatter(tries, 2, 1051) * (brow - 6 - top))
    if (spots.every(spot => Math.abs(spot.x - x) > 3 || Math.abs(spot.y - y) > 3))
      spots.push({ x, y })
  }
  // From the shore to the foot of the hill, as they come on.
  return spots.sort((a, b) => a.y - b.y)
}
