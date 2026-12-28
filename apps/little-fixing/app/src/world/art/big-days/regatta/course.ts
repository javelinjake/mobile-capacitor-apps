import type { regattaGame, Save, Who } from '@ld/little-fixing-core'
import type { Brush } from '../../paint'
import type { Person } from '../../people'
import type { ToyId } from './toy-boats'
import { regattaGame as game } from '@ld/little-fixing-core'
import { dressOf } from '../../../dress'
import { paintPartyFlags } from '../../kit/big-days'
import { wordsWide, write } from '../../kit/letters'
import { wearing } from '../../kit/months'
import { oval, roundThing, stones } from '../../kit/shapes'
import { box, CORAL, CREAM, outlined, picture, PLUM, scatter, YELLOW } from '../../paint'
import { paintPerson, paintPlayer, paintVisitor } from '../../people'
import { paintRaceFlag } from './flag'
import { lifted, paintSea } from './sea'
import { floatToy, paintToy, TOY_COLOURS } from './toy-boats'

/** The race, from the water: six toy boats, the harbour wall behind them, and everybody running along the top of it beside their own. */

type Sailor = regattaGame.Sailor

export interface CoursePlan {
  width: number
  height: number
  /** Where people’s feet are, along the top of the wall, and where the water starts under it. */
  wall: number
  water: number
  /** From the start to the finish, in pixels. */
  long: number
  lane: (index: number) => number
}

const [COPING, DROP] = [5, 8]
/** Before the start, and after the finish. */
const [RUN_UP, RUN_OUT] = [48, 74]

export function planCourse(width: number, height: number): CoursePlan {
  const wall = Math.max(39, Math.round(height * 0.36))
  const water = wall + COPING + DROP
  const [first, last] = [water + 16, height - 5]
  return { width, height, wall, water, long: Math.round(Math.max(420, width * 2.9)), lane: index => first + (last - first) * index / 5 }
}

export interface CourseShown {
  heat: regattaGame.Heat
  wind: regattaGame.Wind
  /** Seconds since the push. Nought is on the line, waiting. */
  now: number
  /** Seconds for the water and the flags, which do not wait for anybody. */
  clock: number
  hull: regattaGame.HullId
  /** How you have set yours, so far. */
  sail: regattaGame.SailSet
  /** You have just shouted: 1, and then less and less. */
  shout: number
}

interface Afloat {
  who: Sailor
  x: number
  lane: number
  isIn: boolean
}

/** From the wall outwards. Yours is the nearest to you, so nobody’s sail is ever in front of it. */
const LANES: readonly Sailor[] = ['Fitz', 'Noor', 'Len', 'Wren', 'Dov', 'you']
/** They wait on a slant, so that there are six of them to see. It has gone by the time it matters. */
const SLANT = 6

/** After the line they run on a bit, and stop, the first of them furthest out of the way. */
function afloatAt({ long }: CoursePlan, { boats }: regattaGame.Heat, now: number): Afloat[] {
  return LANES.map((who, lane) => {
    const place = boats.findIndex(boat => boat.who === who)
    const boat = boats[place]!
    const since = Math.max(0, now - boat.seconds)
    const along = game.alongAt(boat, now)
    return { who, lane, isIn: since > 0, x: RUN_UP + long * along + (2.5 - lane) * SLANT * (1 - along) + (12 + (5 - place) * 7) * (1 - Math.exp(-since * 1.4)) }
  })
}

/** Yours is always in the picture, and whoever is winning is too, if there is room for both. */
function lookingAt({ width, long }: CoursePlan, boats: readonly Afloat[]): number {
  const you = boats.find(({ who }) => who === 'you')!.x
  const front = Math.max(...boats.map(({ x }) => x))
  const middle = Math.min((you + front) / 2 + 6, you + width * 0.32)
  return Math.max(0, Math.min(RUN_UP + long + RUN_OUT - width, middle - width / 2))
}

/** Side by side along the wall in the order of the boats, and when one boat goes by another so does whoever is shouting for it. */
function runners(boats: readonly Afloat[]): { who: Sailor, x: number }[] {
  const middle = boats.reduce((sum, { x }) => sum + x, 0) / boats.length
  return boats.map(({ who, x }) => {
    const past = boats.reduce((sum, other) => other.who === who ? sum : sum + 1 / (1 + Math.exp((other.x - x) / 5)), 0)
    return { who, x: middle + (x - middle) * 0.55 + (past - 2.5) * 13 }
  })
}

const figureOf = (who: Sailor): Person => who === 'you' ? paintPlayer() : paintPerson(who)
const STEPS = ['left', 'stand', 'right', 'stand'] as const
const toyOf = (who: Sailor, hull: regattaGame.HullId): ToyId => who === 'you' ? hull : who as ToyId

/** Whoever has not got a boat, and where along the wall they have found to stand. */
const WATCHING: readonly (readonly [at: number, who: Who | number])[] = [
  [0.02, 'Mags'],
  [0.12, 0],
  [0.2, 'Marta'],
  [0.31, 1],
  [0.36, 2],
  [0.47, 'Mrs Lall'],
  [0.55, 'Olwen'],
  [0.63, 3],
  [0.72, 'Joyce'],
  [0.77, 4],
  [0.86, 'Pat'],
  [0.95, 5],
  [1.09, 'Kit'],
]

/** The far side of the harbour, and the wall. It goes by slower than the boats do, the way far off things do. */
function paintBehind(plan: CoursePlan) {
  const { width, long, wall, water } = plan
  const wide = RUN_UP + long + RUN_OUT
  const far = picture(Math.ceil(width + wide * 0.3), wall, (brush) => {
    box(brush, '#A9DCF3', 0, 0, width + wide, wall)
    for (let x = 0; x < width + wide * 0.3; x += 17) {
      const tall = 7 + Math.floor(scatter(x, 1, 181) * 9)
      const tone = ['#C9D8EE', '#E3CDE4', '#D9E6DC', '#EBDCC8'][Math.floor(scatter(x, 2, 182) * 4)]!
      box(brush, '#9FC0DA', x - 1, wall - 12 - tall, 19, tall + 12)
      box(brush, tone, x, wall - 11 - tall, 17, tall + 11)
      box(brush, '#B9A0B8', x, wall - 13 - tall, 17, 3)
      box(brush, '#9FC0DA', x + 4, wall - 6 - tall, 3, 4)
      box(brush, '#9FC0DA', x + 10, wall - 6 - tall, 3, 4)
    }
  })
  const near = picture(wide, water, (brush) => {
    box(brush, '#C6BCCB', 0, wall, wide, COPING)
    box(brush, '#DDD5DD', 0, wall, wide, 1)
    box(brush, PLUM, 0, wall - 1, wide, 1)
    for (let joint = 11; joint < wide; joint += 24)
      box(brush, '#A299A8', joint, wall + 1, 1, COPING - 1)
    stones(brush, 0, wall + COPING, wide, DROP, { width: 18, height: 7 }, { gap: '#5F5870', faces: ['#7E768C', '#7E768C', '#867E94', '#766E85'] }, 137)
    box(brush, '#5F5870', 0, wall + COPING, wide, 1)
    box(brush, 'rgba(32, 18, 58, 0.34)', 0, water - 2, wide, 2)
  })
  return { far, near, flags: paintPartyFlags(120, 6) }
}

/** Two poles in the water with a string of squares across the course. */
function paintLine(brush: Brush, x: number, { water, height }: CoursePlan, isFinish: boolean) {
  for (let y = water; y < height; y += 3)
    box(brush, isFinish ? ((y / 3 | 0) % 2 ? PLUM : '#FFFFFF') : 'rgba(255, 255, 255, 0.55)', x, y, isFinish ? 3 : 1, isFinish ? 3 : 2)
  if (isFinish) {
    for (let y = water; y < height; y += 3)
      box(brush, (y / 3 | 0) % 2 ? '#FFFFFF' : PLUM, x + 3, y, 3, 3)
  }
}

function paintBuoy(brush: Brush, x: number, y: number) {
  oval(brush, 'rgba(32, 18, 58, 0.25)', x - 6, y - 1, 14, 5)
  roundThing(brush, CORAL, x - 5, y - 10, 11, 11)
  box(brush, CREAM, x - 4, y - 6, 9, 3)
  box(brush, PLUM, x, y - 14, 1, 5)
  box(brush, YELLOW, x + 1, y - 14, 4, 3)
}

/** Six dots on a string, for how far everybody has got, because somebody is always out of the picture. */
function paintString(brush: Brush, boats: readonly Afloat[], { long, width }: CoursePlan) {
  const [from, wide] = [7, width - 45]
  outlined(brush, 'rgba(255, 248, 234, 0.92)', from - 5, 2, wide + 11, 9)
  box(brush, '#C9BFA8', from, 6, wide, 1)
  box(brush, PLUM, from + wide, 4, 1, 5)
  for (const { who, x } of boats.toSorted((one, other) => Number(one.who === 'you') - Number(other.who === 'you'))) {
    const at = from + Math.round(Math.min(1, (x - RUN_UP) / long) * wide)
    const [size, up] = who === 'you' ? [7, 3] : [5, 4]
    roundThing(brush, TOY_COLOURS[who as keyof typeof TOY_COLOURS], at - Math.floor(size / 2), up, size, size)
  }
}

export function createCoursePainter(plan: CoursePlan, save: Save, { water }: regattaGame.Regatta) {
  const { width, height, wall, long, lane } = plan
  const { far, near, flags } = wearing(dressOf('harbour', save), () => paintBehind(plan))
  const finish = RUN_UP + long
  // Over the top of the flags on the poles, where there is sky enough: those are the ones to look at.
  const bunting = Math.max(0, wall - 58)

  return (brush: Brush, { heat, wind, now, clock, hull, sail, shout }: CourseShown) => {
    const boats = afloatAt(plan, heat, now)
    const from = Math.round(lookingAt(plan, boats))
    const isHome = (who: Sailor) => heat.boats[0]!.who === who && now > heat.boats[0]!.seconds
    brush.drawImage(far, -Math.round(from * 0.3), 0)
    for (let x = -(from % 118); x < width; x += 118)
      brush.drawImage(flags, x, bunting)
    brush.drawImage(near, -from, 0)
    paintSea(brush, water, from, plan.water, width, height - plan.water, clock)

    // Along the wall: whoever is only watching at the back, then the flags, then six people in a hurry.
    const front = Math.max(...boats.map(({ x }) => x))
    for (const [at, who] of WATCHING) {
      const x = Math.round(RUN_UP + long * at) - from
      if (x < -20 || x > width + 20)
        continue
      const isExcited = now > 0 && Math.abs(front - (x + from)) < 46
      const hop = isExcited && Math.sin(clock * 11 + at * 60) > 0.2 ? 2 : 0
      brush.drawImage((typeof who === 'number' ? paintVisitor(who) : paintPerson(who)).down.stand, x - 7, wall - 29 - hop)
    }
    for (let pole = RUN_UP + 12; pole < finish + RUN_OUT; pole += Math.round(width * 0.62))
      paintRaceFlag(brush, pole - from, wall, wind, clock)
    for (const { who, x } of runners(boats)) {
      const boat = boats.find(one => one.who === who)!
      const isRunning = now > 0 && !boat.isIn
      const step = isRunning ? STEPS[Math.floor(x / 5) % 4]! : 'stand'
      const hop = isHome(who) && Math.sin(clock * 12) > 0 ? 4 : who === 'you' && shout > 0 ? Math.round(shout * 5) : 0
      brush.drawImage(figureOf(who)[now === 0 || boat.isIn ? 'down' : 'right'][step], Math.round(x) - 7 - from, wall - 25 - hop)
      if (who === 'you' && shout > 0)
        paintShout(brush, Math.round(x) - from, wall - 38 - hop)
    }

    paintLine(brush, RUN_UP + 33 - from, plan, false)
    paintLine(brush, finish - from, plan, true)
    for (const buoy of [1, 2])
      paintBuoy(brush, Math.round(RUN_UP + long * buoy / 3) - from, plan.water + 12)
    for (const { who, x, lane: index, isIn } of boats) {
      const { up, nose, lean } = lifted(water, x, lane(index), clock)
      const [atX, atY] = [Math.round(x) - from, Math.round(lane(index) - up)]
      if (atX < -20 || atX > width + 20)
        continue
      const set = who === 'you' ? sail : game.sailFor(wind)
      const blow = wind === 'across' && now > 0 && !isIn ? -2.5 : 0
      floatToy(brush, paintToy(toyOf(who, hull), set), atX, atY, lean + blow, nose)
      wake(brush, atX, atY, now > 0 && !isIn, clock + index)
    }
    for (const buoy of [1, 2])
      paintBuoy(brush, Math.round(RUN_UP + long * buoy / 3) - from + 8, height - 1)
    if (now > 0)
      paintString(brush, boats, plan)
  }
}

/** Foam at the front, and two lines of it behind. */
function wake(brush: Brush, x: number, y: number, isGoing: boolean, clock: number) {
  box(brush, 'rgba(255, 255, 255, 0.75)', x - 11, y + 1, 22, 1)
  if (!isGoing)
    return
  const lap = Math.floor(clock * 8) % 3
  box(brush, '#FFFFFF', x + 12 - lap, y, 4, 1)
  for (let bit = 0; bit < 3; bit++)
    box(brush, bit === 0 ? '#FFFFFF' : '#A9E0EC', x - 18 - bit * 5 - lap, y + (bit % 2), 4 - bit, 1)
}

/** The only word there is time for. */
function paintShout(brush: Brush, x: number, y: number) {
  const wide = wordsWide('GO!') + 7
  outlined(brush, '#FFFFFF', x - Math.floor(wide / 2), y, wide, 11)
  box(brush, PLUM, x - 1, y + 11, 3, 1)
  write(brush, 'GO!', x - Math.floor(wide / 2) + 4, y + 3, CORAL)
}
