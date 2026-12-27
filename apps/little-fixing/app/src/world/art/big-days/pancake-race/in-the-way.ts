import type { pancakeGame } from '@ld/little-fixing-core'
import type { Moment, Sprite } from '../../../places/types'
import type { Brush } from '../../paint'
import { takeTurns } from '../../../places/types'
import { paintCat } from '../../bits'
import { partyNow } from '../../kit/big-days'
import { wordsWide, write } from '../../kit/letters'
import { hangs, line, oval } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, shade, stamp, YELLOW } from '../../paint'
import { paintPancake } from './pancakes'

/** What there is at a chalk mark: over your head, or under your feet. Each is drawn as it is, and with your pancake on it. */

type ObstacleId = pancakeGame.ObstacleId

/** The middle of the mark, and where the feet of anybody running by it are. */
export interface Spot { x: number, feet: number }

/** Where the bottom of anything overhead is, above the feet: over a pancake that is flipped low, and right in the way of a high one. */
const OVERHEAD = 47
/** Behind everybody who runs. */
const BEHIND = 10

const pancake = (brush: Brush, look: Parameters<typeof paintPancake>[0], x: number, y: number) => brush.drawImage(paintPancake(look), x, y)

/** Two poles with something between them. */
function poles(name: string, { x, feet }: Spot, wide: number, tall: number): Sprite {
  return {
    name: `${name}-poles`,
    x: x - wide / 2 - 3,
    feet: feet - BEHIND,
    looks: { plain: () => picture(wide + 6, tall, (brush) => {
      for (const left of [0, wide]) {
        shade(brush, left, tall - 2, 8, 2, 0.3)
        outlined(brush, '#C99A5B', left + 1, 0, 4, tall)
        box(brush, '#E3B878', left + 2, 1, 1, tall - 3)
      }
    }) },
  }
}

const WASHING = { wide: 78, tall: 30 }
function paintWashing(isWearingIt: boolean, sways: number) {
  const { wide, tall } = WASHING
  return picture(wide, tall, (brush) => {
    for (let x = 0; x < wide; x++)
      box(brush, PLUM, x, hangs(x / wide, 4), 1, 1)
    const hang = (x: number, width: number, deep: number, face: string, hem: string) => {
      const y = 1 + hangs((x + width / 2) / wide, 4)
      outlined(brush, face, x, y, width, deep)
      box(brush, 'rgba(255, 255, 255, 0.7)', x + 1, y + 1, width - 2, 1)
      for (let fold = 4 + sways; fold < width - 2; fold += 6)
        box(brush, 'rgba(32, 18, 58, 0.12)', x + fold, y + 2, 2, deep - 4)
      box(brush, hem, x + 1, y + deep - 4, width - 2, 2)
      for (const peg of [x + 2, x + width - 4])
        box(brush, CORAL, peg, y - 1, 2, 3)
    }
    hang(3, 20, 24, '#FFFFFF', '#C4A2D8')
    hang(25, 13, 14, '#EAF3FB', '#8FB8E0')
    hang(41, 13, 14, '#EAF3FB', '#8FB8E0')
    hang(56, 20, 24, '#FFFFFF', '#C4A2D8')
    if (isWearingIt)
      pancake(brush, 'hung', 35, 3)
  })
}

const SIGN = 'KEEP LEFT'
const BUNTING = { wide: wordsWide(SIGN) + 34, tall: 24 }
function paintBunting(isWearingIt: boolean) {
  const colours = partyNow()
  const { wide, tall } = BUNTING
  return picture(wide, tall, (brush) => {
    line(brush, PLUM, 0, 0, wide - 1, 0)
    for (let flag = 0; flag * 9 + 8 < wide; flag++) {
      for (let row = 0; row < 7; row++) {
        const inset = Math.floor(row / 2)
        box(brush, PLUM, flag * 9 + 1 + inset, 1 + row, 8 - inset * 2, 1)
        if (row < 6)
          box(brush, colours[flag % colours.length]!, flag * 9 + 2 + inset, 1 + row, 6 - inset * 2, 1)
      }
    }
    const left = Math.floor((wide - wordsWide(SIGN)) / 2)
    outlined(brush, CREAM, left - 5, 10, wordsWide(SIGN) + 10, 13)
    write(brush, SIGN, left, 14, PLUM)
    if (isWearingIt)
      pancake(brush, 'on-top', left + wordsWide(SIGN) - 8, 12)
  })
}

const FLYING = [
  ['KK...........KK', 'KWKK.......KKWK', '.KWWK.....KWWK.', '..KWWKKKKKWWK..', '...KWWWWWWKWYY.', '....KKWWWWWWK..', '......KKKKKK...'],
  ['...............', '....KKKKKK.....', '..KKWWWWWWKKK..', '.KWWGKWWWWKWYY.', 'KWWGK.KKKKGWK..', 'KWGK......KGWK.', '.KK........KK..'],
]
function paintFlyingGull(frame: number, hasIt: boolean) {
  return picture(15, hasIt ? 14 : 7, (brush) => {
    stamp(brush, FLYING[frame]!, { K: PLUM, W: '#FFFFFF', G: '#A9B4C2', Y: YELLOW })
    if (hasIt)
      pancake(brush, 'flat', 4, 7)
  })
}

const HAT = ['...KKKKKK...', '..KNNNNnNK..', '..KNNNNnNK..', '..KRRRRRRK..', 'KKNNNNNNNNKK', '.KKKKKKKKKK.']
function paintWind(hasIt: boolean) {
  return picture(74, 26, (brush) => {
    for (const [x, y, wide] of [[0, 6, 22], [14, 14, 30], [44, 3, 20], [50, 20, 22], [4, 22, 16]] as const) {
      box(brush, 'rgba(255, 255, 255, 0.85)', x, y, wide, 1)
      box(brush, 'rgba(255, 255, 255, 0.85)', x + wide, y - 1, 2, 1)
    }
    for (const [x, y] of [[10, 11], [40, 8], [62, 12]] as const)
      line(brush, '#8A6A3A', x, y, x + 2, y - 2, 2)
    stamp(brush, HAT, { K: PLUM, N: '#6D5A46', n: '#8B7660', R: CORAL }, 24, 2)
    if (hasIt)
      pancake(brush, 'falling', 50, 7)
  })
}

const DUCK = ['..KKK......', '.KHHHK.....', 'YKHKHK.....', 'YYHHHK...K.', '..KwKKKKKbK', '.KBBbbbbbbK', '.KBbDDDDbK.', '.KBBbbbbbK.', '..KKKKKKK..']
const DUCKS = [{ across: -24, down: 5, isDrake: true }, { across: -4, down: -1, isDrake: false }, { across: 15, down: 4, isDrake: false }]
function paintRaceDuck(isDrake: boolean, foot: number, hasIt: boolean) {
  return picture(13, 17, (brush) => {
    shade(brush, 1, 15, 11, 2, 0.24)
    stamp(brush, DUCK, isDrake
      ? { K: PLUM, H: '#2F8F6A', Y: YELLOW, w: '#FFFFFF', B: '#8A5A44', b: '#C9CED8', D: '#8F97A8' }
      : { K: PLUM, H: '#B98A5A', Y: YELLOW, w: '#B98A5A', B: '#A2744A', b: '#C99A66', D: '#7F5A3A' }, 1, 5)
    box(brush, YELLOW, 4 + foot, 14, 2, 2)
    box(brush, YELLOW, 7 - foot, 14, 2, 1)
    if (hasIt)
      pancake(brush, 'on-top', 1, 1)
  })
}

function paintRacePuddle(hasIt: boolean) {
  return picture(50, 15, (brush) => {
  // Its own, because it is always dry on the day, and this one was here first.
    for (const [colour, inset] of [['#4E4B63', 0], ['#6E86A8', 1], ['#8FAAC8', 3]] as const) {
      oval(brush, colour, inset, 3 + inset, 30 - inset * 2, 10 - inset * 2)
      oval(brush, colour, 12 + inset, 1 + inset, 38 - inset * 2, 12 - inset * 2)
    }
    box(brush, '#E3EFF7', 18, 4, 12, 1)
    box(brush, '#B9CEE2', 28, 8, 9, 1)
    if (hasIt)
      pancake(brush, 'on-top', 18, 2)
  })
}

function paintRaceCat(frame: number, hasIt: boolean) {
  return picture(18, 16, (brush) => {
    shade(brush, 1, 13, 16, 3, 0.24)
    brush.drawImage(paintCat()[frame]!, 1, 3)
    if (hasIt)
      pancake(brush, 'on-top', 1, 6)
  })
}

/** A folding table, with a form on it and a pen on a very short string. */
function paintForm(hasIt: boolean) {
  return picture(30, 24, (brush) => {
    shade(brush, 1, 20, 28, 4, 0.3)
    for (const x of [3, 24]) {
      line(brush, PLUM, x, 11, x + 2, 21, 2)
      line(brush, PLUM, x + 2, 11, x, 21, 2)
    }
    outlined(brush, '#C99A5B', 0, 7, 30, 6)
    box(brush, '#E3B878', 1, 8, 28, 1)
    if (hasIt) {
      pancake(brush, 'on-top', 9, 2)
      line(brush, '#3F62B5', 12, 5, 17, 5)
    }
    else {
      outlined(brush, '#FFFFFF', 9, 2, 12, 8)
      for (const y of [4, 6])
        box(brush, '#8B96AD', 11, y, 7, 1)
    }
    line(brush, '#3F62B5', 23, 3, 21, 8)
  })
}

const looks = (paint: (hasIt: boolean) => HTMLCanvasElement) => ({ plain: () => paint(false), wearing: () => paint(true) })

/** Everything that is at one mark. `hasIt` is whether your pancake has ended up on it. */
export function inTheWay(id: ObstacleId, spot: Spot, hasIt: () => boolean): Sprite[] {
  const { x, feet } = spot
  const now = () => hasIt() ? 'wearing' : 'plain'
  /** For the ones that move: which frame, and whether it has it. */
  const moving = (frames: number, seconds: number) => (moment: Moment) => `${takeTurns(moment, frames, seconds)} ${now()}`
  const framed = (paint: (frame: number, isWearing: boolean) => HTMLCanvasElement) => (look: string) => paint(Number(look[0]), look.endsWith('wearing'))
  const name = `race-${id}`
  switch (id) {
    case 'washing':
      return [
        poles(name, spot, WASHING.wide, OVERHEAD + WASHING.tall - BEHIND),
        { name, x: x - WASHING.wide / 2, feet: feet - OVERHEAD + 4, layer: 'over', looks: framed((frame, isWearing) => paintWashing(isWearing, frame * 2)), now: moving(2, 0.7) },
      ]
    case 'bunting':
      return [
        poles(name, spot, BUNTING.wide, OVERHEAD + BUNTING.tall - BEHIND),
        { name, x: x - BUNTING.wide / 2, feet: feet - OVERHEAD, layer: 'over', looks: looks(paintBunting), now },
      ]
    case 'gulls':
      return [0, 1].map((index): Sprite => ({
        name: `${name}-${index}`,
        x: x - 8,
        feet: feet - OVERHEAD - 6,
        layer: 'over',
        looks: framed(paintFlyingGull),
        now: moment => `${takeTurns({ ...moment, now: moment.now + index * 0.2 }, 2, 0.28)} ${index === 0 ? now() : 'plain'}`,
        at: ({ now: time, isCalm }) => {
          const round = (isCalm ? 0.6 : time * 1.5) + index * Math.PI
          return { x: Math.round(Math.cos(round) * 24), y: Math.round(Math.sin(round) * 7) }
        },
      }))
    case 'wind':
      return [{ name, x: x - 37, feet: feet - OVERHEAD, layer: 'over', looks: looks(paintWind), now, at: ({ now: time, isCalm }) => isCalm ? { x: 0, y: 0 } : { x: Math.round(Math.sin(time * 2.1) * 7), y: Math.round(Math.sin(time * 3.3) * 2) } }]
    case 'ducks':
      return DUCKS.map(({ across, down, isDrake }, index): Sprite => ({
        name: `${name}-${index}`,
        x: x + across,
        feet: feet + down,
        looks: framed((frame, isWearing) => paintRaceDuck(isDrake, frame, isWearing)),
        now: moment => `${takeTurns(moment, 2, 0.3)} ${index === 1 ? now() : 'plain'}`,
      }))
    case 'puddle':
      return [{ name, x: x - 25, feet: feet + 5, layer: 'floor', looks: looks(paintRacePuddle), now }]
    case 'cat':
      return [{ name, x: x - 9, feet: feet + 5, looks: framed(paintRaceCat), now: moving(2, 1.4) }]
    case 'form':
      return [{ name, x: x - 15, feet: feet - 7, looks: looks(paintForm), now }]
  }
}
