import type { feteGame, Save, Who } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import { feteGame as game } from '@ld/little-fixing-core'
import { dressOf } from '../../../dress'
import { partyNow } from '../../kit/big-days'
import { write } from '../../kit/letters'
import { wearing } from '../../kit/months'
import { oval, roundThing } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, YELLOW } from '../../paint'
import { paintPerson } from '../../people'
import { paintRingLying } from './cushion'
import { paintPrize } from './prizes'
import { awningTall, paintAcrossTheRoad, paintAwning, paintRosettes, SHADED } from './stall'

/** The hoopla from behind the chalk line: five pegs with a prize on each, getting smaller as they get further off, and a flag for the wind. */

export interface HooplaPlan {
  width: number
  height: number
  awning: number
  /** Where the mat starts, at the back. */
  back: number
  /** Where a spot on the mat is in the picture, and how big things are there: 1 is right in front of you. */
  spot: (across: number, along: number) => { x: number, y: number, size: number }
  /** The nearest throw to a finger. */
  aimAt: (x: number, y: number) => feteGame.Throw
}

/** The chalk line, and the hand with the ring in it. */
const HAND = 15

export function planHoopla(width: number, height: number): HooplaPlan {
  const awning = awningTall(height)
  const back = Math.max(awning + 24, Math.round(height * 0.38))
  const near = height - HAND
  const deep = near - back - 5
  const step = (width - 20) / 2 / (game.ACROSS + 0.7)
  const size = (along: number) => 1 - 0.42 * along / game.HARDEST
  const down = (along: number) => near - deep * (1.35 * along / game.HARDEST - 0.35 * (along / game.HARDEST) ** 2)
  return {
    width,
    height,
    awning,
    back,
    spot: (across, along) => ({ x: width / 2 + across * step * size(along), y: down(along), size: size(along) }),
    aimAt: (x, y) => {
      const levels = Array.from({ length: game.HARDEST }, (_, index) => index + 1)
      const hard = levels.reduce((best, one) => Math.abs(down(one) - y) < Math.abs(down(best) - y) ? one : best)
      const left = Math.round((x - width / 2) / step / size(hard))
      return { left: Math.max(-game.ACROSS, Math.min(game.ACROSS, left)), hard }
    },
  }
}

/** A ring in the air: where it is over on the mat, and how far off it, in pixels. */
export interface Flying {
  across: number
  along: number
  up: number
  /** How far tipped up it is, from 0 to 1. It wobbles. */
  tip: number
}

export interface HooplaShown {
  aim: feteGame.Throw
  /** Where your hand has wandered to. */
  sway: feteGame.Sway
  /** Every ring that has come down, in the order you threw them. */
  landed: readonly feteGame.Landed[]
  flying: Flying | null
  /** Rings you have not thrown yet, with the one in your hand. */
  left: number
  /** Seconds, for the flag. It hangs still at 0. */
  now: number
  rosettes: feteGame.Rosettes
  isYours: boolean
}

const GRASS = ['#78B868', '#6CAB5E'] as const

function paintMat(brush: Brush, plan: HooplaPlan) {
  const { width, height, back, spot } = plan
  box(brush, PLUM, 0, back - 1, width, 1)
  for (let y = back; y < height; y += 4)
    box(brush, GRASS[(y / 4 | 0) % 2]!, 0, y, width, 4)
  // Wren has chalked numbers on it. There is one for how hard, and one for how far over.
  for (let along = 1; along <= game.HARDEST; along++) {
    const [from, to] = [spot(-game.ACROSS - 0.35, along), spot(game.ACROSS + 0.35, along)]
    for (let x = Math.round(from.x); x < to.x; x += 5)
      box(brush, 'rgba(255, 255, 255, 0.5)', x, Math.round(from.y), 2, 1)
    write(brush, String(along), Math.max(1, Math.round(from.x) - 5), Math.round(from.y) - 2, CREAM)
  }
  for (let across = -game.ACROSS; across <= game.ACROSS; across++) {
    for (let along = 0.6; along <= game.HARDEST + 0.3; along += 0.36) {
      const { x, y } = spot(across, along)
      box(brush, across === 0 ? 'rgba(255, 255, 255, 0.75)' : 'rgba(255, 255, 255, 0.42)', Math.round(x), Math.round(y), 1, 1)
    }
  }
  const line = height - HAND + 1
  box(brush, CREAM, 0, line, width, 2)
  for (let across = -game.ACROSS; across <= game.ACROSS; across++)
    write(brush, String(Math.abs(across)), Math.round(spot(across, 0).x) - 1, line + 5, CREAM)
}

function paintPeg(brush: Brush, x: number, y: number, size: number, index: number) {
  const [main, other, bright] = partyNow()
  const [wide, tall] = [Math.round(13 * size), Math.round(9 * size)]
  oval(brush, SHADED, Math.round(x - wide / 2) - 1, y - 2, wide + 4, 5)
  outlined(brush, [main, other, bright][index % 3]!, Math.round(x - wide / 2), y - tall, wide, tall + 1)
  for (let stripe = 3; stripe < wide - 2; stripe += 4)
    box(brush, CREAM, Math.round(x - wide / 2) + stripe, y - tall + 1, 1, tall - 1)
}

/** The flag that says which way it is blowing. It is off the pier, and it takes its job seriously. */
function paintWindFlag(brush: Brush, x: number, base: number, wind: -1 | 1, now: number) {
  outlined(brush, '#C99A5B', x - 1, base - 27, 3, 28)
  roundThing(brush, YELLOW, x - 2, base - 30, 5, 5)
  for (let along = 0; along < 16; along++) {
    const wave = Math.round(Math.sin(along * 0.55 - now * 7) * (now === 0 ? 0 : along / 9))
    const half = 5 - Math.floor(along / 4)
    const at = wind > 0 ? x + 2 + along : x - 2 - along
    box(brush, PLUM, at, base - 21 - half + wave, 1, half * 2)
    if (half > 1)
      box(brush, along % 8 < 4 ? CORAL : CREAM, at, base - 20 - half + wave, 1, half * 2 - 2)
  }
}

const ringSize = (size: number) => ({ wide: Math.round(25 * size), tall: Math.max(5, Math.round(10 * size)) })

/** Whoever is watching from behind it. Marta is being a wall. */
const WATCHING: readonly Who[] = ['Wren', 'Marta', 'Olwen', 'Kit', 'Fitz', 'Dov']

export function createHooplaPainter(plan: HooplaPlan, save: Save, { pegs, wind }: feteGame.Hoopla) {
  const { width, height, awning, back, spot } = plan
  const flagAt = wind > 0 ? 8 : width - 9
  const behind = wearing(dressOf('street', save), () => picture(width, height, (brush) => {
    paintAcrossTheRoad(brush, width, awning - 4, back, (save.seed + 2) % 5)
    const each = Math.min(19, Math.floor((width - 44) / WATCHING.length))
    const first = Math.round((width - each * WATCHING.length) / 2)
    WATCHING.forEach((who, index) => {
      const figure = paintPerson(who).down.stand
      brush.drawImage(figure, first + index * each + Math.floor((each - 14) / 2), back - 21 - (index % 2))
    })
    paintMat(brush, plan)
  }))
  const before = wearing(dressOf('street', save), () => picture(width, awning + 2, brush => paintAwning(brush, width, awning)))
  /** Furthest off first, so that what is nearer stands in front. */
  const order = pegs.map((_, index) => index).sort((one, other) => pegs[other]!.along - pegs[one]!.along)

  return (brush: Brush, { aim, sway, landed, flying, left, now, rosettes, isYours }: HooplaShown) => {
    brush.drawImage(behind, 0, 0)
    brush.drawImage(before, 0, 0)
    paintRosettes(brush, rosettes, awning)
    paintWindFlag(brush, flagAt, back + 9, wind, now)

    const lying = (ring: feteGame.Landed, half?: 'back' | 'front') => {
      const over = ring.peg === null ? null : pegs[ring.peg]!
      const { x, y, size } = over ? spot(over.across, over.along) : spot(ring.across, ring.along)
      const { wide, tall } = ringSize(size)
      paintRingLying(brush, Math.round(x - wide / 2), Math.round(y - tall / 2), wide, tall, isYours, half)
    }
    for (const ring of landed.filter(({ peg }) => peg === null))
      lying(ring)
    for (const index of order) {
      const { prize, across, along } = pegs[index]!
      const { x, y, size } = spot(across, along)
      const won = landed.find(({ peg }) => peg === index)
      if (won)
        lying(won, 'back')
      paintPeg(brush, Math.round(x), Math.round(y), size, index)
      if (!won)
        paintPrize(brush, prize, Math.round(x), Math.round(y) - Math.round(9 * size) + 1)
      if (won)
        lying(won, 'front')
    }

    if (flying) {
      const { x, y, size } = spot(flying.across, flying.along)
      const { wide, tall } = ringSize(size)
      oval(brush, SHADED, Math.round(x - wide / 2), Math.round(y - tall / 2) + 1, wide, tall)
      paintRingLying(brush, Math.round(x - wide / 2), Math.round(y - tall / 2 - flying.up), wide, Math.max(4, Math.round(tall + flying.tip * wide * 0.5)), isYours)
      return
    }
    if (left === 0)
      return
    // Chalk dots to where it would go if there were no wind, and a ring of them there.
    const to = spot(aim.left + sway.across, Math.max(0.4, aim.hard + sway.along))
    const from = { x: width / 2 + (aim.left + sway.across) * 2, y: height - 8 }
    for (let dot = 1; dot < 9; dot++) {
      const part = dot / 9
      const [x, y] = [from.x + (to.x - from.x) * part, from.y + (to.y - from.y) * part - Math.sin(Math.PI * part) * 16]
      box(brush, '#FFFFFF', Math.round(x), Math.round(y), 2, 2)
    }
    const { wide, tall } = ringSize(to.size)
    for (let turn = 0; turn < 18; turn++) {
      const angle = turn / 18 * Math.PI * 2
      const [x, y] = [Math.round(to.x + Math.cos(angle) * wide / 2), Math.round(to.y + Math.sin(angle) * tall / 2)]
      box(brush, PLUM, x, y + 1, 2, 1)
      box(brush, turn % 2 === 0 ? YELLOW : '#FFFFFF', x, y, 2, 1)
    }
    for (let spare = 1; spare < left; spare++)
      paintRingLying(brush, width - 27 - spare * 5, height - 12 - spare * 2, 24, 9, isYours)
    paintRingLying(brush, Math.round(from.x) - 14, height - 14, 28, 12, isYours)
  }
}
