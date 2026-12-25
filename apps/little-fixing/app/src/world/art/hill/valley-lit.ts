import type { Brush } from '../paint'
import { box, picture, scatter } from '../paint'
import { HOUSES, SHORE, WORKS } from './valley'

/** The village after dark, from the top of the hill: a lot of very small windows, and somebody behind each. */

export function paintVillageLit(brush: Brush) {
  for (const [x, feet, wide] of HOUSES) {
    for (let pane = 2; pane < wide - 1; pane += 3) {
      if (scatter(x, pane, 661) < 0.75)
        box(brush, '#FFE08A', x + pane, feet - 3, 1, 2)
    }
  }
  // The works, all night, and the station clock.
  for (let pane = 0; pane < 3; pane++)
    box(brush, '#FFD98A', WORKS.x + 11 + pane * 5, WORKS.feet - 7, 4, 3)
  box(brush, '#FFF3C4', 283, SHORE - 31, 3, 3)
  for (let lamp = 0; lamp < 7; lamp++)
    box(brush, '#FFF3C4', 138 + lamp * 18, SHORE - 11, 1, 1)
  // The pier has every colour it can get.
  const colours = ['#FF9A86', '#FFE08A', '#8FEBD8', '#FFFFFF']
  for (let bulb = 0; bulb < 18; bulb++)
    box(brush, colours[bulb % 4]!, 367 + bulb * 4, SHORE - 2, 1, 1)
  for (let bulb = 0; bulb < 12; bulb++) {
    const turn = bulb / 12 * Math.PI * 2
    box(brush, colours[bulb % 4]!, Math.round(416 + Math.cos(turn) * 11), Math.round(SHORE - 13 + Math.sin(turn) * 11), 1, 1)
  }
  // What the sea does with it all.
  for (let dash = 0; dash < 26; dash++)
    box(brush, `rgba(255, 224, 138, ${scatter(dash, 1, 663) < 0.5 ? 0.35 : 0.6})`, 364 + Math.floor(scatter(dash, 2, 663) * 74), SHORE + 5 + Math.floor(scatter(dash, 3, 663) * 14), 3, 1)
}

/** How long the far light is on each of its four sides, and where it is in the picture: 160 by 40. */
const BEAMS = [{ from: -1, long: 78 }, { from: -1, long: 26 }, { from: 1, long: 78 }, { from: 1, long: 26 }]

export function paintBeam(frame: number) {
  return picture(160, 40, (brush) => {
    const { from, long } = BEAMS[frame]!
    for (let out = 0; out < long; out++) {
      const wide = 1 + Math.floor(out / 9)
      box(brush, `rgba(255, 243, 196, ${Math.round((0.75 - out / long * 0.65) * 20) / 20})`, 80 + from * (out + 3), 20 - Math.floor(wide / 2), 1, wide)
    }
    box(brush, '#FFFFFF', 79, 18, 3, 4)
  })
}
