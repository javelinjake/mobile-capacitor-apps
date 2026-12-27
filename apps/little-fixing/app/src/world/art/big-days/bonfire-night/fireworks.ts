import type { bonfireGame } from '@ld/little-fixing-core'
import type { Rgb } from '../../kit/glow'
import { bonfireGame as game } from '@ld/little-fixing-core'
import { scatter } from '../../paint'
import { createLight, fade, spot, streak } from './light'

/** What each of the seven kinds does once it is lit: where its sparks go, and for how long. Every distance is a share of the sky, so it is the same show on any phone. */

type Kind = bonfireGame.Kind
type Colour = bonfireGame.Colour

/** From nought to one, and a little over for what burns brightest. */
const COLOURS: Record<Colour, Rgb> = {
  gold: [1, 0.66, 0.2],
  silver: [0.82, 0.86, 1],
  red: [1, 0.2, 0.16],
  green: [0.26, 1, 0.36],
  blue: [0.24, 0.42, 1],
  violet: [0.74, 0.3, 1],
}
const WHITE: Rgb = [1, 0.96, 0.86]
const EMBER: Rgb = [1, 0.5, 0.16]
const SMOKE: Rgb = [0.3, 0.3, 0.42]
const mixed = (one: Rgb, other: Rgb, share: number): Rgb => [one[0] + (other[0] - one[0]) * share, one[1] + (other[1] - one[1]) * share, one[2] + (other[2] - one[2]) * share]

interface Spark {
  x: number
  y: number
  /** Shares of the sky a second. */
  right: number
  down: number
  age: number
  lasts: number
  colour: Rgb
  strength: number
  /** How much of its speed the air takes off it in a second. */
  drag: number
  falls: number
  /** The ones that leave a long trail. */
  isSlow: boolean
  /** Goes off by itself at the end, as a little star. */
  pops: boolean
  /** One of the big slow ones, as fat as a pea. */
  isFat: boolean
}

/** One that has been lit, and how far through it is. */
interface Lit {
  kind: Kind
  colour: Colour
  /** Along the sky, and where it goes up to. */
  x: number
  top: number
  age: number
  salt: number
  /** How many of its things it has done: stars sent up, or sparks let go. */
  done: number
}

/** Seconds from the match until there is nothing more to see. */
export const LASTS: Record<Kind, number> = { fountain: 4.6, wheel: 4.6, candle: 5.6, rocket: 3.7, willow: 5.2, crackler: 4.2, whistler: 3.4 }
/** How long a thing takes to get up there. */
const CLIMB = 0.95
/** Between one star of a Roman candle and the next: never more than three of anything in a second. */
const EACH_STAR = 0.62
const STARS = 6
const STAR_COLOURS: readonly Colour[] = ['red', 'green', 'blue', 'gold', 'violet', 'silver']
/** The most sparks there can be at once, however many are sent up together. */
const MOST = 1100
const TRAIL = 0.2
const LONG_TRAIL = 0.7

/** A pixel, and the four that touch it. */
const BESIDE = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const

/** How long something stays bright, over its life: straight away, and then slower and slower to go. */
const burns = (through: number) => through < 0.65 ? 1 : (1 - through) / 0.35

/**
 * A night sky to let things off in. `light` sends one up, `step` moves the whole lot on, and `lights` is what there is to see.
 * With `isStill` nothing fades, for one long look at the whole of it at once.
 */
export function createFireworks({ width, height, isStill = false }: { width: number, height: number, isStill?: boolean }) {
  const [quick, slow] = [createLight(width, height), createLight(width, height)]
  let sparks: Spark[] = []
  let lit: Lit[] = []
  let count = 0
  // A wide sky is no taller, so what goes sideways goes as far as it would go up.
  const shape = height / width
  const at = (x: number, y: number) => ({ x: x * width, y: y * height })
  const roll = (salt: number) => scatter(count++, salt, 907)

  function letGo(spark: Pick<Spark, 'x' | 'y' | 'right' | 'down' | 'lasts' | 'colour'> & Partial<Spark>) {
    if (sparks.length < MOST)
      sparks.push({ age: 0, strength: 1, drag: 1.4, falls: 0.16, isSlow: false, pops: false, isFat: false, ...spark })
  }

  /** A ball of them, seen from the front: as many towards you as to either side, so it is round and not a ring. */
  function burst(x: number, y: number, many: number, fast: number, each: (index: number) => Partial<Spark> & Pick<Spark, 'colour' | 'lasts'>) {
    for (let index = 0; index < many; index++) {
      const turn = roll(1) * Math.PI * 2
      const towards = roll(2) * 2 - 1
      const out = Math.sqrt(1 - towards * towards) * fast * (0.9 + roll(3) * 0.2)
      letGo({ x, y, right: Math.cos(turn) * out * shape, down: Math.sin(turn) * out, ...each(index) })
    }
  }

  /** Something on its way up, slowing as it gets there. The sparks it drops behind are half the fun. */
  function climb(one: Lit, before: number, tail: Rgb, strength: number, wobble = 0) {
    const place = (age: number) => {
      const through = Math.min(1, age / CLIMB)
      return { x: one.x + Math.sin(age * 19) * wobble * shape * through, y: 1 - (1 - one.top) * (1 - (1 - through) ** 1.8) }
    }
    const [from, to] = [place(before), place(Math.min(CLIMB, one.age))]
    streak(slow, at(from.x, from.y), at(to.x, to.y), tail, strength * 0.42)
    spot(quick, to.x * width, to.y * height, WHITE, strength)
    if (roll(11) < 0.75)
      letGo({ x: to.x, y: to.y, right: (roll(12) - 0.5) * 0.09 * shape, down: 0.05 + roll(13) * 0.09, lasts: 0.35 + roll(14) * 0.3, colour: tail, strength: strength * 0.6 })
  }

  /** Whether it got to this many seconds just now. */
  const passes = (one: Lit, before: number, when: number) => before < when && one.age >= when

  const goes: Record<Kind, (one: Lit, before: number, seconds: number) => void> = {
    rocket(one, before) {
      if (one.age <= CLIMB + 0.05)
        climb(one, before, EMBER, 0.9)
      if (!passes(one, before, CLIMB))
        return
      const colour = COLOURS[one.colour]
      burst(one.x, one.top, 126, 0.7, index => ({ colour: index % 9 === 0 ? WHITE : colour, lasts: 1.6 + roll(21) * 0.9, drag: 1.9, falls: 0.11 }))
      // A smaller one of another colour inside it.
      const heart = one.colour === 'red' ? COLOURS.gold : mixed(colour, WHITE, 0.55)
      burst(one.x, one.top, 48, 0.34, () => ({ colour: heart, lasts: 1.3 + roll(22) * 0.6, drag: 1.9, falls: 0.11 }))
    },
    willow(one, before) {
      if (one.age <= CLIMB + 0.05)
        climb(one, before, COLOURS.gold, 0.8)
      if (passes(one, before, CLIMB))
        burst(one.x, one.top, 74, 0.44, () => ({ colour: COLOURS.gold, lasts: 2.3 + roll(31) * 1.2, drag: 1.25, falls: 0.2, isSlow: true, strength: 0.9 }))
    },
    crackler(one, before) {
      if (one.age <= CLIMB + 0.05)
        climb(one, before, COLOURS.silver, 0.7)
      if (passes(one, before, CLIMB))
        burst(one.x, one.top, 140, 0.56, () => ({ colour: mixed(COLOURS[one.colour], EMBER, 0.3), lasts: 0.7 + roll(41) * 1.7, drag: 2.3, falls: 0.07, strength: 0.46, pops: true }))
    },
    candle(one, before) {
      for (let star = 0; star < STARS; star++) {
        if (!passes(one, before, 0.1 + star * EACH_STAR))
          continue
        const colour = COLOURS[STAR_COLOURS[(star + one.salt) % STAR_COLOURS.length]!]
        const lean = (star % 2 === 0 ? -1 : 1) * (0.05 + roll(51) * 0.13)
        letGo({ x: one.x, y: 1, right: lean * shape, down: -0.98 - roll(52) * 0.12, lasts: 1.35, colour, drag: 0.55, falls: 0.42, strength: 1.1, isSlow: true, isFat: true })
        burst(one.x, 0.985, 9, 0.12, () => ({ colour: EMBER, lasts: 0.4, falls: 0.3 }))
      }
      // Each of them comes to a small soft star at the top.
      for (let star = 0; star < STARS; star++) {
        if (!passes(one, before, 0.1 + star * EACH_STAR + 1.2))
          continue
        const which = sparks.findLast(spark => spark.lasts === 1.35 && spark.age > 1.1)
        if (which)
          burst(which.x, which.y, 34, 0.24, () => ({ colour: which.colour, lasts: 0.7 + roll(53) * 0.5, drag: 2.2, falls: 0.12, strength: 0.9 }))
      }
    },
    fountain(one) {
      const dies = 3.4
      if (one.age > dies)
        return
      const force = Math.min(1, one.age / 0.7) * Math.min(1, (dies - one.age) / 0.8)
      while (one.done < one.age * 92) {
        one.done++
        const lean = (roll(61) + roll(62) - 1) * 0.36
        const colour = roll(63) < 0.14 ? WHITE : mixed(COLOURS[one.colour], EMBER, roll(64) * 0.35)
        letGo({ x: one.x, y: 1, right: lean * shape * (0.6 + force * 0.5), down: -(0.5 + roll(65) * 0.5) * (0.35 + force * 0.75), lasts: 1 + roll(66) * 0.6, colour, drag: 0.5, falls: 0.78, strength: 0.95 })
      }
    },
    wheel(one, before, seconds) {
      const dies = 3.7
      if (one.age > dies)
        return
      const force = Math.min(1, one.age / 1.1) * Math.min(1, (dies - one.age) / 0.7)
      const turned = (age: number) => 8.4 * age * Math.min(1, age / 1.6)
      const hub = { x: one.x, y: 0.6 }
      const reach = 0.075
      for (let arm = 0; arm < 3; arm++) {
        const angle = turned(one.age) + arm * Math.PI * 2 / 3
        const tip = { x: hub.x + Math.cos(angle) * reach * shape, y: hub.y + Math.sin(angle) * reach }
        const was = turned(before) + arm * Math.PI * 2 / 3
        streak(quick, at(hub.x + Math.cos(was) * reach * shape, hub.y + Math.sin(was) * reach), at(tip.x, tip.y), WHITE, force)
        for (let index = 0; index < Math.ceil(seconds * 34); index++) {
          const [out, along] = [0.05 + roll(71) * 0.09, 0.2 + roll(72) * 0.22]
          letGo({
            x: tip.x,
            y: tip.y,
            right: (Math.cos(angle) * out - Math.sin(angle) * -along) * shape * force,
            down: (Math.sin(angle) * out + Math.cos(angle) * -along) * force,
            lasts: 0.45 + roll(73) * 0.45,
            colour: roll(74) < 0.3 ? COLOURS.gold : COLOURS[one.colour],
            drag: 1.7,
            falls: 0.13,
            strength: 0.9,
          })
        }
      }
    },
    whistler(one, before) {
      // All the way up, round and round, and that is that.
      const place = (age: number) => ({ x: one.x + Math.sin(age * 9) * 0.05 * shape * Math.min(1, age), y: 1 - age / 1.7 * 0.94 })
      if (one.age > 1.7)
        return
      const [from, to] = [place(before), place(one.age)]
      streak(slow, at(from.x, from.y), at(to.x, to.y), SMOKE, 0.8)
      spot(quick, to.x * width, to.y * height, COLOURS.silver, 0.75)
    },
  }

  function move(spark: Spark, seconds: number) {
    const from = at(spark.x, spark.y)
    const slows = Math.exp(-spark.drag * seconds)
    spark.age += seconds
    spark.right *= slows
    spark.down = spark.down * slows + spark.falls * seconds
    spark.x += spark.right * seconds
    spark.y += spark.down * seconds
    const through = Math.min(1, spark.age / spark.lasts)
    // White hot to begin with, its own colour nearly all the way, and an ember at the last. A photograph of it is all one white if they all start white.
    const colour = through < 0.12 && !isStill ? mixed(WHITE, spark.colour, through / 0.12) : through > 0.8 ? mixed(spark.colour, EMBER, (through - 0.8) * 2) : spark.colour
    streak(spark.isSlow ? slow : quick, from, at(spark.x, spark.y), colour, spark.strength * burns(through) * (isStill ? 0.72 : 1))
    if (spark.isFat) {
      const middle = at(spark.x, spark.y)
      for (const [right, down] of BESIDE)
        spot(quick, middle.x + right, middle.y + down, right === 0 && down === 0 ? WHITE : spark.colour, burns(through))
    }
    if (spark.pops && through >= 1) {
      const end = at(spark.x, spark.y)
      for (const [right, down] of BESIDE)
        spot(quick, end.x + right, end.y + down, WHITE, right === 0 && down === 0 ? 1 : 0.72)
    }
  }

  function step(seconds: number) {
    if (!isStill) {
      fade(quick, seconds, TRAIL)
      fade(slow, seconds, LONG_TRAIL)
    }
    for (const one of lit) {
      const before = one.age
      one.age += seconds
      goes[one.kind](one, before, seconds)
    }
    sparks.forEach(spark => move(spark, seconds))
    sparks = sparks.filter(({ age, lasts, y }) => age < lasts && y < 1.02)
    lit = lit.filter(({ age, kind }) => age < LASTS[kind])
  }

  return {
    lights: [quick, slow] as const,
    /** Sends one up, and says where it will open. `place` is which of the ten it is, so that they are not all over the same bit of sea. */
    light(kind: Kind, colour: Colour, place: number) {
      const side = [0, -0.6, 0.55, -0.25, 0.8, 0.2, -0.85, 0.4, -0.45, 0][place % game.PLACES]!
      const high = kind === 'willow' ? 0.2 : 0.24 + scatter(place, 1, 911) * 0.1
      const x = 0.5 + side * Math.min(0.24, 0.26 * shape)
      lit.push({ kind, colour, x, top: high, age: 0, salt: place, done: 0 })
      return { x, top: high }
    },
    step,
    /** Nothing going up, and nothing coming down. */
    isDark: () => lit.length === 0 && sparks.length === 0,
  }
}

export type Fireworks = ReturnType<typeof createFireworks>

/** Slow enough for a phone to miss a few, and no slower. */
const LONGEST_STEP = 1 / 30

/** Moves it on by however long it has been, a little at a time. */
export function moveOn(fireworks: Fireworks, seconds: number) {
  for (let left = Math.min(0.2, seconds); left > 0.0001; left -= LONGEST_STEP)
    fireworks.step(Math.min(LONGEST_STEP, left))
}

/** The whole of one, from the match to the last spark, all at once: a photograph with the shutter left open. */
export function exposure(size: { width: number, height: number }, kind: Kind, colour: Colour, place: number): Fireworks {
  const still = createFireworks({ ...size, isStill: true })
  still.light(kind, colour, place)
  for (let seconds = 0; seconds < LASTS[kind]; seconds += LONGEST_STEP)
    still.step(LONGEST_STEP)
  return still
}
