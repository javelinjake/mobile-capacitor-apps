import type { Brush } from '../paint'
import { sand } from '../kit/ground'
import { SNOW, snowNow } from '../kit/months'
import { oval, sprinkle } from '../kit/shapes'
import { water } from '../kit/water'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, shade, YELLOW } from '../paint'
import { driftOrBare } from './ground'
import { HORIZON, outAt, SANDBANK_PICTURE } from './layout'
import { dinghy } from './things'

/** Out past the end of the pier: a sandbank that is only there when it feels like it, and the whole village on the other side of the water. */

const { left: LEFT, top: TOP, width: WIDTH, height: HEIGHT } = SANDBANK_PICTURE
const RIGHT = WIDTH - LEFT
const FAR_LIGHTHOUSE = 246
const FAR_PIER = 300

export function paintSandbank() {
  return picture(WIDTH, HEIGHT, (brush) => {
    brush.translate(LEFT, TOP)
    water(brush, -LEFT, HORIZON, WIDTH, HEIGHT - TOP - HORIZON)
    theVillage(brush)
    theBank(brush)
  })
}

/** Snow stops where the last tide did. */
const SNOW_ENDS = 0.64

/** Dry in the middle, and wetter the nearer you are to the edge. */
function theBank(brush: Brush) {
  const canvas = picture(WIDTH, HEIGHT, (dry) => {
    dry.translate(LEFT, TOP)
    sand(dry, -LEFT, -TOP, WIDTH, HEIGHT)
  })
  for (let y = HORIZON; y < HEIGHT - TOP; y += 2) {
    const inside = Array.from({ length: WIDTH / 2 }, (_, index) => index * 2 - LEFT).filter(x => outAt(x, y) < 1.05)
    for (const x of inside) {
      const out = outAt(x, y)
      if (out < 0.7)
        brush.drawImage(canvas, x + LEFT, y + TOP, 2, 2, x, y, 2, 2)
      else
        box(brush, out < 0.74 ? '#E6CC8C' : scatter(x / 2, y / 2, 211) < 0.015 ? '#EBDDAF' : '#E2C684', x, y, 2, 2)
      if (snowNow() === 2 && out < SNOW_ENDS)
        box(brush, out > SNOW_ENDS - 0.03 ? SNOW.shade : SNOW.face, x, y, 2, 2)
    }
  }
  if (snowNow() > 0)
    sprinkle(-LEFT, 40, WIDTH, 180, { every: 30, chance: snowNow() === 2 ? 0.3 : 0.5, salt: 214 }, (x, y, roll) => driftOrBare(brush, x, y, roll, (at, foot) => outAt(at, foot) < SNOW_ENDS - 0.05))
  // Ribs in the sand, the way the water left them.
  sprinkle(-LEFT, 40, WIDTH, 180, { every: 26, chance: 0.8, salt: 213 }, (x, y, roll) => {
    if (outAt(x, y) > 0.74 && outAt(x + 14, y) < 0.94) {
      box(brush, '#E6CC8C', x, y, 9 + Math.floor(roll * 6), 1)
      box(brush, '#EBDDAF', x + 2, y + 1, 8 + Math.floor(roll * 6), 1)
    }
  })
}

/** From the left: your house, the high street, the lighthouse, the harbour, and the pier with its wheel. You could cover it with your thumb. */
function theVillage(brush: Brush) {
  box(brush, '#A7DBF4', -LEFT, -TOP, WIDTH, 14)
  box(brush, '#C8EBF7', -LEFT, -TOP + 10, WIDTH, TOP + HORIZON - 12)
  for (let x = -LEFT; x < RIGHT; x += 4) {
    const hill = Math.round(6 + 5 * Math.sin(x / 60 + 1) + 3 * Math.sin(x / 23))
    box(brush, '#8CC58C', x, HORIZON - 5 - hill, 4, hill + 3)
    box(brush, '#9BCB88', x, HORIZON - 5 - hill, 4, 1)
  }
  box(brush, '#B7ADBC', -LEFT, HORIZON - 3, WIDTH, 2)
  box(brush, '#F3DDA6', 20, HORIZON - 3, 90, 2)
  box(brush, '#D8F3F8', -LEFT, HORIZON - 1, WIDTH, 1)
  for (const [x, wide, roof] of [[8, 11, CORAL], [60, 9, '#4F6FA8'], [70, 8, CORAL], [79, 10, '#7E798F'], [91, 7, '#2B8C7E'], [99, 11, CORAL], [112, 9, '#4F6FA8'], [170, 13, '#7E798F'], [185, 8, CORAL], [196, 9, '#2B8C7E'], [207, 7, '#4F6FA8']] as const)
    farHouse(brush, x, wide, roof)
  farLighthouse(brush, FAR_LIGHTHOUSE)
  farPier(brush, FAR_PIER)
}

function farHouse(brush: Brush, x: number, wide: number, roof: string) {
  const feet = HORIZON - 3
  box(brush, PLUM, x, feet - 8, wide, 8)
  box(brush, CREAM, x + 1, feet - 4, wide - 2, 4)
  box(brush, roof, x + 1, feet - 7, wide - 2, 3)
  box(brush, '#6FA9C9', x + 2, feet - 3, 2, 2)
  box(brush, '#6FA9C9', x + wide - 4, feet - 3, 2, 2)
}

function farLighthouse(brush: Brush, x: number) {
  const feet = HORIZON - 3
  box(brush, PLUM, x, feet - 21, 7, 21)
  box(brush, CREAM, x + 1, feet - 16, 5, 16)
  for (const stripe of [6, 12])
    box(brush, CORAL, x + 1, feet - stripe, 5, 3)
  box(brush, '#A9D6E8', x + 1, feet - 20, 5, 3)
  box(brush, CORAL, x + 2, feet - 22, 3, 1)
}

function farPier(brush: Brush, x: number) {
  const feet = HORIZON - 2
  for (let step = 0; step < 48; step++) {
    const turn = step / 48 * Math.PI * 2
    box(brush, step % 6 === 0 ? CORAL : PLUM, x + 44 + Math.round(Math.cos(turn) * 9), feet - 12 + Math.round(Math.sin(turn) * 9), 2, 2)
  }
  box(brush, PLUM, x + 44, feet - 12, 2, 10)
  box(brush, '#CA9363', x, feet - 2, 112, 2)
  box(brush, PLUM, x, feet, 112, 1)
  for (let leg = 4; leg < 112; leg += 9)
    box(brush, PLUM, x + leg, feet + 1, 1, 4)
  outlined(brush, YELLOW, x + 74, feet - 8, 14, 7)
  outlined(brush, CORAL, x + 16, feet - 7, 11, 6)
}

/** A light a long way off, lying on the water under it. */
function onTheWater(brush: Brush, x: number) {
  for (const [row, wide] of [[1, 5], [4, 3], [8, 2]] as const)
    box(brush, 'rgba(255, 233, 168, 0.6)', x - Math.floor(wide / 2), HORIZON + row, wide, 1)
}

/** The village after dark, for `paintLit`: every window that has somebody in it. */
export function paintSandbankLit() {
  return picture(WIDTH, HEIGHT, (brush) => {
    brush.translate(LEFT, TOP)
    for (const x of [10, 62, 72, 82, 94, 101, 106, 114, 173, 178, 187, 199, 209, 320, 380])
      box(brush, '#FFD98A', x, HORIZON - 6, 2, 2)
    for (const x of [62, 101, 173])
      onTheWater(brush, x)
  })
}

/** Where the two that you put right yourself stand in their own pictures: 40 wide, and down to a little way out on the water. */
const FAR_LIT = { wide: 40, tall: 44, foot: 14 }
export const FAR_LIGHT = { x: FAR_LIGHTHOUSE + 3 - FAR_LIT.wide / 2, feet: FAR_LIT.foot }
export const FAR_WHEEL = { x: FAR_PIER + 45 - FAR_LIT.wide / 2, feet: FAR_LIT.foot }
function farLit(left: number, paint: (brush: Brush) => void) {
  return picture(FAR_LIT.wide, FAR_LIT.tall, (brush) => {
    brush.translate(-left, FAR_LIT.tall - FAR_LIT.foot)
    paint(brush)
  })
}

/** The lighthouse from out here, with the light on. */
export function paintFarLightLit() {
  return farLit(FAR_LIGHT.x, (brush) => {
    const lamp = HORIZON - 23
    box(brush, 'rgba(255, 233, 168, 0.22)', FAR_LIGHTHOUSE - 15, lamp, 37, 3)
    box(brush, 'rgba(255, 233, 168, 0.4)', FAR_LIGHTHOUSE - 6, lamp, 19, 3)
    box(brush, 'rgba(255, 233, 168, 0.4)', FAR_LIGHTHOUSE - 1, lamp - 2, 9, 7)
    box(brush, '#FFF3C4', FAR_LIGHTHOUSE + 1, lamp, 5, 3)
    onTheWater(brush, FAR_LIGHTHOUSE + 3)
  })
}

/** The big wheel from out here, going round. */
export function paintFarWheelLit(look: number) {
  return farLit(FAR_WHEEL.x, (brush) => {
    for (let step = 0; step < 12; step++) {
      const turn = step / 12 * Math.PI * 2
      box(brush, (step + look) % 2 === 0 ? '#FFE08A' : '#8FE0D6', FAR_PIER + 44 + Math.round(Math.cos(turn) * 9), HORIZON - 14 + Math.round(Math.sin(turn) * 9), 2, 2)
    }
    onTheWater(brush, FAR_PIER + 45)
  })
}

/** Four posts of the pier there used to be, the best one with a hook on it: 40 by 40. */
export function paintOldPier() {
  return picture(44, 40, (brush) => {
    for (const [x, y, tall] of [[2, 6, 30], [14, 12, 22], [26, 2, 36], [36, 16, 20]] as const) {
      shade(brush, x + 2, y + tall - 2, 9, 3)
      outlined(brush, '#7A5136', x, y, 8, tall)
      box(brush, '#A8764A', x + 1, y + 1, 2, tall - 3)
      box(brush, '#C99A5B', x + 1, y + 1, 6, 2)
      box(brush, '#4A6E62', x + 1, y + tall - 8, 6, 7)
      box(brush, '#5E8A72', x + 1, y + tall - 8, 3, 1)
      for (const dot of [3, 9, 13])
        box(brush, '#E1DCE8', x + 2 + dot % 4, y + tall - 12 + dot % 5, 1, 1)
    }
    // The hook.
    box(brush, PLUM, 33, 11, 5, 2)
    box(brush, PLUM, 36, 9, 2, 3)
  })
}

const SEAL = [
  '..................BBB...',
  '.................BLBBB..',
  '.................BBKBBK.',
  '...............BBBBBBw..',
  '....BBBBBBBBBBBBBBBBww..',
  '.LLLLLLBBBBBBBBBBBBB....',
  'BLLLLLLLLBBBBBBBBBBB....',
  'BBBBBBBBBBBBBwwwwBBD....',
  '.DDBBBBBBBBBBBwwBBBD....',
  'DD.DDDDDDDDDDDDDDDBBD...',
  'D...............DDDD....',
]
/** Lying about: 26 by 13. `up` has its tail in the air as well, which is as busy as they get. */
export function paintLyingSeal(isUp: boolean) {
  return picture(26, 13, (brush) => {
    shade(brush, 1, 10, 23, 3)
    const rows = isUp ? ['D.D...............BBB...', '.DD..............BLBBB..', ...SEAL.slice(2)] : SEAL
    for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]] as const)
      eachLetter(rows, (across, down) => box(brush, PLUM, across + x, down + y, 1, 1))
    eachLetter(rows, (across, down, letter) => box(brush, { B: '#7A7690', L: '#9C98B2', D: '#5A5670', w: '#B9B5CA', K: PLUM }[letter]!, across + 1, down + 1, 1, 1))
  })
}

function eachLetter(rows: readonly string[], put: (x: number, y: number, letter: string) => void) {
  rows.forEach((row, y) => [...row].forEach((letter, x) => {
    if (letter !== '.')
      put(x, y, letter)
  }))
}

/** A flag on a stick, two frames, and a sandwich tin: 30 by 36. */
export function paintFlag(frame: number) {
  return picture(30, 36, (brush) => {
    oval(brush, '#E6CC8C', 2, 30, 14, 6)
    box(brush, PLUM, 8, 2, 3, 31)
    box(brush, '#C99A5B', 9, 3, 1, 29)
    for (let x = 0; x < 16; x++) {
      const y = 3 + Math.round(Math.sin(x / 4 + frame * 2) * 1.2)
      box(brush, PLUM, 11 + x, y - 1, 1, 12)
      box(brush, x > 6 && x < 11 ? CREAM : CORAL, 11 + x, y, 1, 10)
    }
    box(brush, PLUM, 27, 3 + Math.round(Math.sin(4 + frame * 2) * 1.2), 1, 10)
    shade(brush, 14, 33, 14, 3)
    outlined(brush, '#4F8FCB', 14, 26, 13, 8)
    box(brush, '#9FD3E6', 15, 27, 11, 2)
    box(brush, YELLOW, 19, 29, 3, 2)
  })
}

/** Mags with her feet up, which is the only time she is not shouting at a rope. 48 by 34. Give her as she is from the front. */
export function paintMagsWaiting(mags: HTMLCanvasElement) {
  return picture(48, 34, (brush) => {
    const boat = picture(48, 34, inside => dinghy(inside, 2, 10))
    brush.drawImage(boat, 0, 0)
    brush.drawImage(mags, 0, 0, mags.width, 19, 14, 0, mags.width, 19)
    // The near side of the boat goes back over her.
    brush.drawImage(boat, 0, 18, 48, 16, 0, 18, 48, 16)
    // Two boots on the edge.
    for (const x of [30, 36]) {
      outlined(brush, YELLOW, x, 13, 5, 7)
      box(brush, '#C98622', x + 1, 18, 3, 1)
    }
  })
}
