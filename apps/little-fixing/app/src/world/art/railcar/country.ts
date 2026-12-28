import type { Brush } from '../paint'
import { paintSheep, paintSheepGrazing } from '../hill/sheep'
import { dressNow, snowNow } from '../kit/months'
import { flowers, paintBush, paintHedge, paintPine, tree } from '../kit/nature'
import { snowOnRoof } from '../kit/roofs'
import { oval, roundThing } from '../kit/shapes'
import { box, outlined, picture, PLUM, scatter, shade } from '../paint'
import { TRAM_PICTURE } from '../tram/layout'

/** What is between one village and the next: fields, mostly, and whoever lives in them. */

/** It comes round again after this long. The tram’s picture is as tall, so the sky and the hills fit behind it. */
export const COUNTRY = { lap: 768, height: TRAM_PICTURE.height }
/** How far down the strip the ground starts, where the hedges stand, and the rails. */
const GROUND = 76
const HEDGE = 98
const RAILS = 188

const standOn = (brush: Brush, one: HTMLCanvasElement, x: number, feet: number) => brush.drawImage(one, x, feet - one.height)

export function paintCountry() {
  const { lap, height } = COUNTRY
  return picture(lap, height, (brush) => {
    field(brush, 0, 260, '#79C267', '#93D67D')
    ploughed(brush, 260, 210)
    field(brush, 470, 298, '#6DB85C', '#8ACB72')
    barn(brush, 330)
    for (const [x, y, leaves] of [[18, 30, 'green'], [196, 26, 'lime'], [236, 32, 'green'], [486, 28, 'green'], [650, 30, 'lime'], [700, 24, 'green']] as const)
      tree(brush, x, y, leaves)
    for (const [x, feet] of [[540, 86], [562, 92], [584, 84]] as const)
      standOn(brush, paintPine(), x, feet)
    for (const [x, feet, one] of [[70, 92, paintSheep('looking')], [112, 96, paintSheepGrazing(0)], [150, 88, paintSheepGrazing(1)], [612, 94, paintSheep('chewing')]] as const)
      standOn(brush, one, x, feet)
    // The hedge, with a gap where the footpath goes through and somebody waves.
    for (const [from, tiles] of [[0, 19], [336, 27]] as const)
      standOn(brush, paintHedge(tiles * 16), from, HEDGE + 14)
    gate(brush, 306, HEDGE + 14)
    for (const [x, colour] of [[214, 'pink'], [420, 'white'], [716, 'yellow']] as const)
      standOn(brush, paintBush(colour), x, HEDGE + 18)
    verge(brush)
    for (const pole of [40, 232, 424, 616])
      telegraph(brush, pole)
  })
}

function field(brush: Brush, x: number, wide: number, main: string, light: string) {
  box(brush, main, x, GROUND, wide, COUNTRY.height)
  box(brush, light, x, GROUND, wide, 2)
  for (let tuft = 0; tuft < wide / 6; tuft++)
    box(brush, light, x + Math.floor(scatter(tuft, x, 461) * (wide - 4)), GROUND + 4 + Math.floor(scatter(tuft, x, 463) * 26), 4, 1)
}

/** The field with something in it: ripe, then stubble, then only earth, then the next lot coming up. */
const CROPS = {
  ripe: { main: '#D9C46A', light: '#E8D88C', rows: '#C2AC52' },
  stubble: { main: '#D6BF84', light: '#E3D09C', rows: '#B99F62' },
  bare: { main: '#7A4F30', light: '#94633E', rows: '#5F3B23' },
  coming: { main: '#7A4F30', light: '#94633E', rows: '#79C267' },
  white: { main: '#79C267', light: '#93D67D', rows: '#5FA952' },
}
function cropNow() {
  if (snowNow() === 2)
    return CROPS.white
  const { month } = dressNow()
  if (['September', 'October'].includes(month))
    return CROPS.stubble
  if (['November', 'December', 'January', 'February'].includes(month))
    return CROPS.bare
  return ['March', 'April'].includes(month) ? CROPS.coming : CROPS.ripe
}

function ploughed(brush: Brush, x: number, wide: number) {
  const { main, light, rows } = cropNow()
  field(brush, x, wide, main, light)
  for (let row = 0; row < 5; row++)
    box(brush, rows, x + 8, GROUND + 5 + row * 5, wide - 16, 1)
}

/** Red, with a very large door, and one hen. */
function barn(brush: Brush, x: number) {
  const y = GROUND - 26
  for (let row = 0; row < 15; row++) {
    box(brush, PLUM, x - 4 + Math.max(0, 9 - row), y - 14 + row, 72 - Math.max(0, 9 - row) * 2, 1)
    box(brush, row % 5 === 4 ? '#5A5368' : '#7C7288', x - 3 + Math.max(0, 9 - row), y - 14 + row, 70 - Math.max(0, 9 - row) * 2, 1)
  }
  snowOnRoof(brush, x - 4, y - 14, 72, { deep: 15, lean: 9 })
  outlined(brush, '#B23F3A', x, y, 64, 34)
  for (let board = 6; board < 64; board += 7)
    box(brush, '#8F2F33', x + board, y + 1, 1, 32)
  outlined(brush, '#FFF3DC', x + 20, y + 8, 24, 26)
  box(brush, '#8F2F33', x + 22, y + 10, 20, 24)
  box(brush, '#5B2230', x + 31, y + 10, 2, 24)
  roundThing(brush, '#FFFDF4', x + 74, GROUND + 8, 9, 7)
  outlined(brush, '#FFFDF4', x + 80, GROUND + 4, 4, 6)
  box(brush, '#E8604E', x + 81, GROUND + 3, 2, 2)
  box(brush, '#F2B53A', x + 84, GROUND + 6, 2, 1)
}

function gate(brush: Brush, x: number, feet: number) {
  for (const post of [x, x + 27])
    outlined(brush, '#8A6B4A', post, feet - 18, 5, 18)
  for (const bar of [feet - 15, feet - 10, feet - 5])
    outlined(brush, '#C99A5B', x + 4, bar, 24, 4)
}

/** Long grass, then stones, then the other pair of rails. */
function verge(brush: Brush) {
  const { lap, height } = COUNTRY
  box(brush, '#5FA952', 0, HEDGE + 14, lap, height)
  shade(brush, 0, HEDGE + 14, lap, 3, 0.2)
  flowers(brush, 0, HEDGE + 18, lap, 22)
  for (let x = 0; x < lap; x += 6)
    box(brush, '#8ACB72', x, HEDGE + 20 + Math.floor(scatter(x, 1, 465) * 26), 2, 3)
  box(brush, '#6B6378', 0, 152, lap, height)
  for (let stone = 0; stone < lap; stone += 5)
    box(brush, stone % 2 === 0 ? '#7D748C' : '#5A5368', stone, 153 + Math.floor(scatter(stone, 2, 467) * 66), 2, 2)
  for (let sleeper = 0; sleeper < lap; sleeper += 16)
    box(brush, '#5B3F2F', sleeper, RAILS - 6, 9, 16)
  for (const rail of [RAILS - 3, RAILS + 5]) {
    box(brush, '#C9CED8', 0, rail, lap, 2)
    box(brush, '#4A4358', 0, rail + 2, lap, 1)
  }
}

/** One every so often, with a bird on it who is not going anywhere. */
function telegraph(brush: Brush, x: number) {
  outlined(brush, '#7A5A43', x, 18, 5, 98)
  box(brush, '#9A7656', x + 1, 19, 1, 96)
  for (const [y, wide] of [[24, 26], [32, 20]] as const) {
    outlined(brush, '#7A5A43', x + 2 - wide / 2, y, wide, 4)
    for (const end of [x + 3 - wide / 2, x - 1 + wide / 2])
      box(brush, '#D3EEF6', end, y - 3, 2, 3)
  }
  if (x % 384 === 40) {
    oval(brush, PLUM, x + 7, 16, 7, 6)
    box(brush, '#F2B53A', x + 14, 18, 2, 1)
  }
}
