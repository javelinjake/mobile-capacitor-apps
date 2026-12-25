import type { Brush } from '../../paint'
import { box, picture, scatter } from '../../paint'
import { SHORE } from './places'
import { paintHarbour, paintHarbourLamps, paintHeadland, paintPier, paintPierLamps } from './shore-sea'
import { paintAllotments, paintHill, paintHome, paintStreet, paintTownLamps } from './shore-town'

/** The whole village at night, seen from the sea wall: one long picture that the ending moves along. In art pixels. */

interface Light { sky: readonly string[], water: string, streaks: readonly string[], wash: string, near: readonly string[] }
const NIGHT: Light = {
  sky: ['#1A1F55', '#1D2560', '#212B6C', '#253278', '#2A3A85', '#304392', '#384D9E', '#4159A8'],
  water: '#1C3F80',
  streaks: ['#28529A', '#3A66B0', '#6C79C8'],
  wash: 'rgba(23, 22, 88, 0.64)',
  near: ['#1E3A52', '#244560', '#17304A'],
}
/** The same village with the beam on it. */
const LIT: Light = {
  sky: ['#4B5590', '#525E9A', '#5A68A4', '#6473AE', '#6F80B8', '#7C8EC0', '#8A9CC8', '#99ABCF'],
  water: '#4A7FAE',
  streaks: ['#6B9CC2', '#A9C9D6', '#F3E9C4'],
  wash: 'rgba(66, 44, 96, 0.14)',
  near: ['#5E8E62', '#79A86E', '#4B7A5A'],
}

export function paintShore(isLit: boolean): HTMLCanvasElement {
  const light = isLit ? LIT : NIGHT
  const { wide, tall } = SHORE
  return picture(wide, tall, (brush) => {
    paintSky(brush, light)
    paintSea(brush, light)
    brush.drawImage(picture(wide, tall, (land) => {
      paintHill(land)
      paintAllotments(land)
      paintHeadland(land)
      paintHarbour(land)
      paintStreet(land)
      paintPier(land)
      paintHome(land)
      // The night lies over everything that is not a light.
      land.globalCompositeOperation = 'source-atop'
      box(land, light.wash, 0, 0, wide, tall)
    }), 0, 0)
    paintMeadow(brush, light)
    paintTownLamps(brush)
    paintHarbourLamps(brush)
    paintPierLamps(brush)
  })
}

function paintSky(brush: Brush, { sky }: Light) {
  const deep = SHORE.horizon / sky.length
  sky.forEach((colour, band) => box(brush, colour, 0, Math.round(band * deep), SHORE.wide, Math.ceil(deep) + 1))
  for (let cell = 0; cell * 17 < SHORE.wide; cell++) {
    for (let row = 0; row < 11; row++) {
      const roll = scatter(cell, row, 401)
      if (roll < 0.34)
        box(brush, roll < 0.06 ? '#FFF8EA' : '#9FA6DE', cell * 17 + Math.floor(scatter(cell, row, 402) * 16), row * 19 + Math.floor(scatter(cell, row, 403) * 18), 1, 1)
    }
  }
  paintMoon(brush, 300, 74)
}

/** A thin one, so the lamp has the night to itself. */
function paintMoon(brush: Brush, x: number, y: number) {
  for (let down = -11; down <= 11; down++) {
    const edge = Math.round(Math.sqrt(121 - down * down))
    const bite = Math.round(Math.sqrt(Math.max(0, 110 - (down + 3) ** 2)))
    const from = -edge
    const to = Math.min(edge, 7 - bite)
    if (to > from)
      box(brush, '#A9A6E0', x + from, y + down, to - from, 1)
  }
}

function paintSea(brush: Brush, { water, streaks }: Light) {
  box(brush, water, 0, SHORE.horizon, SHORE.wide, SHORE.tall - SHORE.horizon)
  box(brush, streaks[0]!, 0, SHORE.horizon, SHORE.wide, 1)
  for (let row = 0; row * 5 < SHORE.tall - SHORE.horizon; row++) {
    for (let cell = 0; cell * 34 < SHORE.wide; cell++) {
      const roll = scatter(cell, row, 411)
      if (roll > 0.5)
        continue
      // Longer and further apart as the water comes towards you.
      const long = 3 + Math.floor(scatter(cell, row, 412) * (4 + row * 0.4))
      box(brush, streaks[roll < 0.08 ? 2 : roll < 0.25 ? 1 : 0]!, cell * 34 + Math.floor(scatter(cell, row, 413) * 28), SHORE.horizon + 3 + row * 5 + Math.floor(scatter(cell, row, 414) * 4), long, 1)
    }
  }
}

/** The grass at your feet, down in the corner. */
function paintMeadow(brush: Brush, { near: [main, rim, dark] }: Light) {
  const edge = (x: number) => 402 + Math.round(6 * Math.sin(x / 37) + 0.0009 * x * x)
  for (let x = 0; x < 400; x++) {
    box(brush, main!, x, edge(x), 1, SHORE.tall - edge(x))
    box(brush, rim!, x, edge(x), 1, 2)
  }
  for (let clump = 0; clump < 210; clump++) {
    const x = Math.floor(scatter(clump, 1, 421) * 380)
    const y = edge(x) + 6 + Math.floor(scatter(clump, 2, 421) * (SHORE.tall - edge(x)))
    box(brush, clump % 3 === 0 ? rim! : dark!, x, y, 1, 2)
    box(brush, clump % 3 === 0 ? rim! : dark!, x + 2, y + 1, 1, 1)
  }
}
