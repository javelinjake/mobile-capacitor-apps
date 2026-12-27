import type { lanternGame, Who } from '@ld/little-fixing-core'
import type { Rgb } from '../../kit/glow'
import type { Brush } from '../../paint'
import type { Holder } from './pane'
import { lanternGame as game } from '@ld/little-fixing-core'
import { addLight, byPixel, dotAt, paintGlow, rgbOf } from '../../kit/glow'
import { oval, stones } from '../../kit/shapes'
import { paintLight } from '../../light'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter } from '../../paint'
import { paintPerson, paintPlayer } from '../../people'
import { holderRoom, lanternHolder, paintLitPane, SPILLS } from './pane'

/** The end of the walk, as the sea sees it: everybody along the quay, a lantern each on the rail, and all of it again in the water. */

export interface QuayShown {
  lantern: lanternGame.Lantern
  holder: Holder
  walkers: readonly lanternGame.Walker[]
  /** Whoever came to meet you. */
  met: readonly Who[]
  /** Whether the light is on, out on the wall. */
  hasLight: boolean
}

const SKY: readonly Rgb[] = ['#0C1030', '#121642', '#1C1E54', '#2A2866', '#3E3474'].map(rgbOf)
const NIGHT = { colour: [96, 84, 140], lamps: 1, shadows: 1 } as const

interface Lines { edge: number, water: number }
/** Where the top of the quay is, and where the water starts. */
function linesIn(height: number): Lines {
  const edge = Math.round(height * 0.54)
  return { edge, water: edge + 27 }
}

/** The hill with the dome on it, the backs of the shops, and the wall with the lighthouse at the end. All of it is a shape against the sky, with somebody in. */
function town(brush: Brush, width: number, edge: number, hasLight: boolean) {
  const far = Math.round(width * 0.24)
  oval(brush, '#1A1A44', far - 78, edge - 58, 170, 120)
  oval(brush, '#161638', -60, edge - 40, 150, 90)
  // The dome, and the one in her window.
  box(brush, '#100E2C', far - 9, edge - 66, 19, 12)
  oval(brush, '#100E2C', far - 9, edge - 75, 19, 18)
  box(brush, '#2A2866', far - 6, edge - 72, 1, 6)
  box(brush, '#FFC458', far + 2, edge - 62, 3, 4)
  addLight(brush, paintGlow(11, 9, '#FFB040', 0.55), far + 3, edge - 60)
  // The backs of the shops.
  for (const [at, wide, tall, colour] of [[0.3, 32, 47, '#141232'], [0.47, 26, 58, '#1A1640'], [0.61, 36, 43, '#141232']] as const) {
    const x = Math.round(width * at)
    box(brush, colour, x, edge - tall, wide, tall)
    for (let step = 0; step < 6; step++)
      box(brush, colour, x - 2 + step * 2, edge - tall - step, wide + 4 - step * 4, 1)
    for (const [window, row] of [[5, 5], [wide - 10, 5], [Math.floor(wide / 2) - 2, 15]] as const) {
      box(brush, scatter(at * 100, window, 3) > 0.3 ? '#FFC458' : '#E8946C', x + window, edge - tall + row, 4, 5)
      box(brush, colour, x + window + 2, edge - tall + row, 1, 5)
    }
  }
  const tower = Math.round(width * 0.88)
  for (let row = 0; row < 56; row++) {
    const half = 5 + Math.floor(row / 14)
    box(brush, Math.floor(row / 11) % 2 === 0 ? '#5C4470' : '#3A2450', tower - half, edge - 56 + row, half * 2, 1)
  }
  box(brush, '#100E2C', tower - 7, edge - 58, 14, 2)
  box(brush, hasLight ? '#FFF6D8' : '#1C1E54', tower - 4, edge - 66, 8, 8)
  box(brush, '#100E2C', tower - 5, edge - 69, 10, 3)
  box(brush, '#100E2C', tower - 1, edge - 66, 1, 8)
  if (hasLight)
    addLight(brush, paintGlow(34, 26, '#FFE0A0', 0.6), tower, edge - 62)
}

/** Everybody who fits along the rail, with you in the middle, and the rest looking over their shoulders. */
function people(brush: Brush, width: number, edge: number, who: readonly Who[]) {
  const middle = Math.round(width / 2)
  const [apart, tall] = [16, paintPlayer().down.stand.height]
  const beside = Math.floor((width / 2 - 15) / apart)
  const [front, back] = [who.slice(0, beside * 2), who.slice(beside * 2)]
  // One each side by turns, so that whoever is nearest the front of the line is nearest to you.
  const placeOf = (index: number, start: number) => middle + (index % 2 === 0 ? -1 : 1) * (start + Math.floor(index / 2) * apart)
  back.forEach((one, index) => brush.drawImage(paintPerson(one).down.stand, placeOf(index, apart / 2) - 7, edge - tall - 13))
  front.forEach((one, index) => brush.drawImage(paintPerson(one).down.stand, placeOf(index, apart + 2) - 7, edge - tall - (index % 3 === 0 ? 4 : 5)))
  brush.drawImage(paintPlayer().down.stand, middle - 7, edge - tall - 5)
}

/** Everything over the water, all of which keeps still. */
function paintAbove(width: number, height: number, { lantern, holder, walkers, met, hasLight }: QuayShown): HTMLCanvasElement {
  const { edge, water } = linesIn(height)
  const middle = Math.round(width / 2)
  const rail = edge - 11
  const room = holderRoom(3)
  // A little one is one pixel to a square on a phone, and two where there is room for that.
  const small = width > 330 ? 2 : 1
  const little = holderRoom(small)
  const littleWide = game.ACROSS * small + little.side * 2
  const start = game.ACROSS * 1.5 + room.side + 2
  const apart = Math.max(littleWide + 1, Math.min(littleWide + 9, Math.floor((width / 2 - start - 2) / Math.ceil(walkers.length / 2))))
  const hung = walkers.map((walker, index) => ({
    ...walker,
    x: Math.round(middle + (index % 2 === 0 ? -1 : 1) * (start + littleWide / 2 + Math.floor(index / 2) * apart)),
    drop: 1 + (index * 5) % 4,
  }))
  const yours = { left: middle - game.ACROSS * 1.5, top: rail + 1 + room.top }

  const sky = byPixel(width, water, (x, y) => [...SKY[Math.max(0, Math.min(SKY.length - 1, Math.floor(y / edge * SKY.length - 0.5 + dotAt(x, y))))]!, 255] as [number, number, number, number])
  return picture(width, water, (brush) => {
    brush.drawImage(sky, 0, 0)
    for (let star = 0; star < width / 3; star++)
      box(brush, ['#8C84C8', '#C8C0F0', CREAM][star % 3]!, Math.floor(scatter(star, 1, 81) * width), Math.floor(scatter(star, 2, 81) ** 1.4 * edge * 0.75), 1, 1)
    town(brush, width, edge, hasLight)

    const quay = picture(width, water, (near) => {
      stones(near, 0, edge, width, water - edge, { width: 18, height: 9 }, { gap: '#4A4468', faces: ['#7E78A0', '#8A84AC', '#76709A'], light: '#A09AC0' }, 5)
      box(near, PLUM, 0, edge, width, 1)
      box(near, '#C4BEDC', 0, edge + 1, width, 2)
      box(near, '#2E4A48', 0, water - 4, width, 4)
      people(near, width, edge, [...walkers.map(({ who }) => who), ...met])
      box(near, PLUM, 0, rail - 1, width, 3)
      box(near, '#B9B2D0', 0, rail, width, 1)
      for (let x = middle % 44; x < width; x += 44)
        outlined(near, '#8B83B0', x + 20, rail - 3, 4, edge - rail + 4)
    })
    const light = picture(width, water, () => {})
    paintLight(light, { ...NIGHT, colour: [...NIGHT.colour] }, [
      ...hung.map(({ x }) => ({ x, y: rail + 6, reach: { x: 17, y: 25 } })),
      { x: middle, y: rail + 12, reach: { x: 46, y: 38 } },
    ])
    // Only what is there takes the light, and not the sky behind it.
    const shone = picture(width, water, (near) => {
      near.drawImage(quay, 0, 0)
      near.globalCompositeOperation = 'multiply'
      near.drawImage(light, 0, 0)
      near.globalCompositeOperation = 'destination-in'
      near.drawImage(quay, 0, 0)
      near.globalCompositeOperation = 'source-over'
    })
    brush.drawImage(shone, 0, 0)

    for (const { x, drop, tint, lantern: theirs } of hung) {
      const left = x - game.ACROSS * small / 2
      const top = rail + drop + little.top
      box(brush, PLUM, x, rail + 1, 1, drop + 1)
      addLight(brush, paintGlow(14 * small, 14 * small, SPILLS[tint], 0.55), x, top + game.ACROSS * small / 2)
      lanternHolder(brush, left, top, small, 'printed', PLUM)
      brush.drawImage(paintLitPane(theirs, small, tint), left, top)
    }
    const spill = paintGlow(50, 44, SPILLS.amber, 0.6)
    addLight(brush, spill, middle, yours.top + 15)
    lanternHolder(brush, yours.left, yours.top, 3, holder, CORAL)
    brush.drawImage(paintLitPane(lantern, 3), yours.left, yours.top)
    addLight(brush, spill, middle, yours.top + 15, 0.14)
  })
}

export function createQuay(shown: QuayShown) {
  let kept = null as { width: number, height: number, above: HTMLCanvasElement } | null

  return (brush: Brush, { width, height }: { width: number, height: number }, seconds: number, isCalm: boolean) => {
    if (kept?.width !== width || kept.height !== height)
      kept = { width, height, above: paintAbove(width, height, shown) }
    const { above } = kept
    const { water } = linesIn(height)
    brush.drawImage(above, 0, 0)
    // The same again upside down, a row at a time. The further down it is, the more it wanders.
    const deep = height - water
    for (let row = 0; row < deep; row++) {
      const from = water - 1 - Math.round(row * 0.92)
      if (from < 0)
        break
      const wanders = Math.sin(row * 0.42 - (isCalm ? 0 : seconds * 1.5)) * Math.min(3, 0.7 + row * 0.045)
      brush.drawImage(above, 0, from, width, 1, Math.round(wanders), water + row, width, 1)
    }
    // And the further down it is, the more of it is only sea.
    for (let band = 0; band < 4; band++) {
      brush.globalAlpha = 0.24 + band * 0.1
      const from = Math.round(deep * band / 4)
      box(brush, '#0A1440', 0, water + from, width, Math.round(deep * (band + 1) / 4) - from)
    }
    brush.globalAlpha = 1
    // Flat places on it that catch no light at all, and a few that do.
    for (let index = 0; index < width / 5; index++) {
      const [row, start] = [Math.floor(scatter(index, 4, 82) * deep), scatter(index, 5, 82) * width]
      const drifts = isCalm ? 0 : Math.sin(seconds * 0.5 + index) * 3
      box(brush, index % 4 === 0 ? 'rgba(200, 214, 255, 0.34)' : 'rgba(10, 16, 56, 0.55)', Math.round(start + drifts), water + row, 4 + Math.floor(row / 8) + (index % 3) * 2, 1)
    }
    box(brush, 'rgba(255, 214, 150, 0.22)', 0, water, width, 1)
  }
}
