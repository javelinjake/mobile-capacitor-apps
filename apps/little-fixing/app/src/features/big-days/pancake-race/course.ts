import type { pancakeGame, Save, Who } from '@ld/little-fixing-core'
import type { PancakeLook } from '@/world/art/big-days/pancake-race/pancakes'
import type { Brush } from '@/world/art/paint'
import type { Look, Person, Step } from '@/world/art/people'
import type { Moment, Sprite } from '@/world/places/types'
import { pancakeGame as game, lightAt, monthOf, village, whoIsIn } from '@ld/little-fixing-core'
import { inTheWay } from '@/world/art/big-days/pancake-race/in-the-way'
import { paintPan, paintPancake, PAN, pancakeSize, turned } from '@/world/art/big-days/pancake-race/pancakes'
import { wearing } from '@/world/art/kit/months'
import { mirrored, picture } from '@/world/art/paint'
import { paintPerson, paintPlayer, PERSON } from '@/world/art/people'
import { dressOf } from '@/world/dress'
import { places } from '@/world/places'
import { onItsDay, setStill } from '@/world/still'

/**
 * The race, as somebody running beside you would see it: the real high street, with the real people who have come to it, and
 * six with pans going up the pavement, over the road, and back along the front.
 */

const TILE = 16
/** Where it starts, where it turns, and the feet of anybody running, in the street’s own pixels. */
const LANE = { from: 72, turn: 72 + game.COURSE.out * TILE, up: 220, back: 220 + game.COURSE.across * TILE }
/** Half way over the road, where whoever is running changes from being behind the road to being in front of it. */
const HALF_WAY = game.COURSE.out + game.COURSE.across / 2

export interface RaceShown {
  /** How far round you are, in tiles. */
  gone: number
  isMoving: boolean
  /** How far in front of you each of the others is. Behind you is less than nothing. */
  ahead: Readonly<Record<string, number>>
  /** What has come of each mark so far. */
  flips: readonly pancakeGame.Flip[]
  /** Yours, part of the way through going up and coming down, from 0 to 1. */
  flight: number | null
  height: pancakeGame.Height
  /** The last flip, when everybody’s goes up at once. 1 is when they have all come down. */
  together: number | null
}

interface Spot { x: number, feet: number, facing: Look }

/** Where that far round is. It goes a little way past both ends. */
function spotAt(tiles: number): Spot {
  const { out, across } = game.COURSE
  if (tiles <= out)
    return { x: LANE.from + tiles * TILE, feet: LANE.up, facing: 'right' }
  if (tiles <= out + across)
    return { x: LANE.turn, feet: LANE.up + (tiles - out) * TILE, facing: 'down' }
  return { x: LANE.turn - (tiles - out - across) * TILE, feet: LANE.back, facing: 'left' }
}

/** You, and then everybody else with a pan. */
export const RACERS: readonly (Who | null)[] = [null, 'Marta', ...game.RIVALS]

/** Room either side of somebody for a pan, whichever way they are going. */
const ROOM = 18
const RACER = { width: PERSON.width + ROOM * 2, height: PERSON.height }
const PAN_AT = { x: ROOM + 10, y: 15 }
/** How far somebody has gone, in tiles, before they put the other foot down. */
const STRIDE = 0.42
/** What is in the way is a little past the chalk, so that a pancake that goes up at one comes down at the other. */
const PAST = 1
/** Tiles gone, after dropping one, before they have another. */
const WITHOUT = 2.6
/** How high they go, in pixels. A low one stays under the washing. */
const RISES = { low: 24, high: 62, together: 58 }

const GRIP = { 'grip-thick': 'thick', 'grip-thin': 'thin' } as const

function paintRacer(person: Person, facing: Look, step: Step, grip: Parameters<typeof paintPan>[0]) {
  const isLeft = facing === 'left'
  const racer = picture(RACER.width, RACER.height, (brush) => {
    brush.drawImage(person[isLeft ? 'right' : facing][step], ROOM, 0)
    brush.drawImage(paintPan(grip), PAN_AT.x, PAN_AT.y)
  })
  return isLeft ? mirrored(racer) : racer
}

/** The middle of somebody’s pan, and what a pancake in it stands on. */
const panOf = ({ x, feet, facing }: Spot) => ({ x: x + (PAN_AT.x + PAN.middle - RACER.width / 2) * (facing === 'left' ? -1 : 1), y: feet - RACER.height + PAN_AT.y + 2 })

/** Up quickly, slower at the top, and down. */
const arc = (along: number) => 4 * along * (1 - along)

/** Not all on the same line, so that nobody runs through anybody. */
const STAGGER = [0, -5, 3, -3, 5, -6]

/** By the finish, for whoever has gone along there to watch the end of it. */
const AT_THE_END: Partial<Record<Who, { x: number, feet: number }>> = { 'Arthur': { x: 118, feet: 270 }, 'Mrs Lall': { x: 152, feet: 270 }, 'Bex': { x: 134, feet: 268 } }
const NEARLY_THERE = 66
const TRAM = ['tram', 'tram-lit']

/** What there is on the way back is not there until you are, or it would look as if it was in your way on the way out. */
export const isInSight = ({ at }: Pick<pancakeGame.Mark, 'at'>, gone: number): boolean => at <= game.COURSE.out || gone >= game.COURSE.out

/**
 * Whose head each of the six comes down on, when they all go up at once: whoever is next along. Yours is on whoever it is said
 * to be on, and anybody who would have had theirs there as well has Marta’s head instead.
 */
export function headFor(who: Who | null, yours: Who): Who | null {
  if (!who)
    return yours
  const next = RACERS[(RACERS.indexOf(who) + 1) % RACERS.length]!
  return next === yours ? 'Marta' : next
}

/** How much room there is round whoever has yours on, in art pixels, at the edge of the picture. */
const EDGE = 18

/** The middle of the picture, moved along no further than it takes to have somebody who is standing at `x` in it. */
export const keepingInSight = (middle: number, width: number, x: number): number => Math.max(x + EDGE - width / 2, Math.min(x - EDGE + width / 2, middle))

/** `yours` is whoever yours comes down on at the very end. */
export function createCoursePainter(save: Save, course: readonly pancakeGame.Mark[], grip: pancakeGame.GripId, yours: Who) {
  const light = lightAt(save.minute, monthOf(save.day))
  const street = onItsDay('street', places.street, save)
  const dress = dressOf('street', save)
  /** In the colours of the month, like everything else that has been put out. */
  const dressed = (sprite: Sprite): Sprite => {
    const { looks } = sprite
    return { ...sprite, looks: look => wearing(dress, () => typeof looks === 'function' ? looks(look) : looks[look]!()), now: sprite.now ?? (() => Object.keys(looks)[0]!) }
  }
  let shown: RaceShown = { gone: 0, isMoving: false, ahead: {}, flips: [], flight: null, height: 'low', together: null }
  const onTheWay = (mark: pancakeGame.Mark) => (sprite: Sprite): Sprite => ({ ...sprite, now: moment => isInSight(mark, shown.gone) ? sprite.now!(moment) : null })

  /** Everybody who has only come to watch, and where they are by now. */
  const watching = new Map<Who, () => Spot>()
  const goneBy = (who: Who | null) => shown.gone + (who ? shown.ahead[who] ?? 0 : 0)
  const stoodAt = (who: Who | null): Spot => {
    const spot = spotAt(goneBy(who))
    return { ...spot, feet: spot.feet + STAGGER[RACERS.indexOf(who)]! }
  }

  function racer(who: Who | null): Sprite[] {
    const person = who ? paintPerson(who) : paintPlayer()
    const isPast = () => goneBy(who) > HALF_WAY
    return [false, true].map((isBack): Sprite => {
      const feet = (isBack ? LANE.back : LANE.up) + STAGGER[RACERS.indexOf(who)]!
      return {
        name: `race-${who ?? 'you'}-${isBack ? 'back' : 'up'}`,
        x: 0,
        feet,
        looks: (look) => {
          const [facing, step] = look.split(' ') as [Look, Step]
          return paintRacer(person, facing, step, who ? 'plain' : GRIP[grip])
        },
        now: () => {
          if (isPast() !== isBack)
            return null
          const step = shown.isMoving ? Math.floor(goneBy(who) / STRIDE) % 2 === 0 ? 'left' : 'right' : 'stand'
          return `${shown.together === null ? stoodAt(who).facing : 'down'} ${step}`
        },
        at: () => {
          const spot = stoodAt(who)
          return { x: Math.round(spot.x) - RACER.width / 2, y: Math.round(spot.feet) - feet }
        },
      }
    })
  }

  /** Where somebody’s pancake is, and which way up. Null when it is on something else. */
  function pancakeOf(who: Who | null): { look: PancakeLook, x: number, y: number } | null {
    const pan = panOf(stoodAt(who))
    const gone = goneBy(who)
    if (shown.together !== null) {
      // Up from their own pan, and down on somebody’s head.
      const head = headFor(who, yours)
      const next = (head && watching.get(head)?.()) ?? stoodAt(head)
      const along = shown.together
      const top = next.feet - RACER.height - 1
      return { look: along >= 1 ? 'on-top' : turned(along, 3), x: pan.x + (next.x - pan.x) * along, y: pan.y + (top - pan.y) * along - RISES.together * arc(along) }
    }
    if (!who && shown.flight !== null)
      return { look: turned(shown.flight, shown.height === 'high' ? 2 : 1), x: pan.x, y: pan.y - RISES[shown.height] * arc(shown.flight) }
    const isLost = course.some(({ at, drops }, index) => (who ? drops === who : shown.flips[index] === 'dropped') && gone >= at && gone < at + WITHOUT)
    if (isLost)
      return null
    if (!who) {
      const isHeld = course.some(({ at }, index) => shown.flips[index] === 'held' && gone >= at && gone < at + 1)
      return isHeld ? { look: 'falling', x: pan.x + (stoodAt(who).facing === 'left' ? -7 : 7), y: pan.y + 4 } : { look: 'flat', ...pan }
    }
    // The others flip theirs as they go by, whoever is watching.
    const mark = course.find(({ at }) => gone >= at && gone < at + 1.6)
    const along = mark ? (gone - mark.at) / 1.6 : 0
    return { look: mark ? turned(along, 1) : 'flat', x: pan.x, y: pan.y - (mark ? RISES[mark.wants] * arc(along) : 0) }
  }

  const pancakes = RACERS.map((who): Sprite => ({
    name: `race-pancake-${who ?? 'you'}`,
    x: 0,
    feet: 0,
    layer: 'over',
    looks: look => paintPancake(look as PancakeLook),
    now: () => pancakeOf(who)?.look ?? null,
    at: () => {
      const { look, x, y } = pancakeOf(who)!
      const { width, height } = pancakeSize(look)
      return { x: Math.round(x - width / 2), y: Math.round(y) + (look === 'edge' || look === 'rising' || look === 'falling' ? Math.floor(height / 2) : 0) }
    },
  }))

  /** Everybody who has come to watch, where they are standing, looking at you. */
  const crowd = whoIsIn(village, save, 'street').filter(({ who }) => !RACERS.includes(who)).map(({ who, at }): Sprite => {
    const form = who === 'Noor' ? course.findIndex(({ obstacle }) => obstacle === 'form') : -1
    const beside = form >= 0 ? spotAt(course[form]!.at) : null
    const home = beside ? { x: beside.x + 40, feet: beside.feet - 8 } : { x: at.x * TILE + 8, feet: at.y * TILE + 13 }
    const stands = () => shown.gone > NEARLY_THERE ? AT_THE_END[who] ?? home : home
    watching.set(who, () => ({ ...stands(), facing: 'down' }))
    return {
      name: `race-watching-${who}`,
      x: 0,
      feet: home.feet,
      looks: look => paintPerson(who)[look as Look].stand,
      now: () => {
        const you = spotAt(shown.gone)
        const { x, feet } = stands()
        return Math.abs(you.x - x) < 14 ? you.feet > feet ? 'down' : 'up' : you.x > x ? 'right' : 'left'
      },
      at: ({ now, isCalm }: Moment) => {
        const { x, feet } = stands()
        const isNear = Math.abs(spotAt(shown.gone).x - x) < 60
        const hop = isNear && !isCalm && (shown.isMoving || shown.together !== null) ? Math.round(Math.abs(Math.sin(now * 9 + x)) * 2) : 0
        return { x: x - PERSON.width / 2, y: feet - home.feet - hop }
      },
    }
  })

  const paint = setStill({
    ...street,
    sprites: [
      // The tram waits for the pancakes, or it would drive straight through everybody.
      ...street.sprites.filter(({ name }) => !TRAM.includes(name)),
      ...crowd,
      ...course.flatMap((mark, index) => inTheWay(mark.obstacle, spotAt(mark.at + PAST), () => shown.flips[index] === 'dropped').map(dressed).map(onTheWay(mark))),
      ...RACERS.flatMap(racer),
      ...pancakes,
    ],
  }, light)
  const { x: left, y: top, width: wide, height: tall } = places.street.picture

  return (brush: Brush, { width, height }: { width: number, height: number }, now: RaceShown, moment: Pick<Moment, 'now' | 'isCalm'>) => {
    shown = now
    const you = spotAt(shown.gone)
    // Looking a little way up the road, and turning round as you do.
    const turning = Math.max(-1, Math.min(1, (HALF_WAY - shown.gone) / (game.COURSE.across / 2)))
    const ahead = you.x + turning * Math.min(28, width * 0.16)
    // On a narrow one, whoever yours comes down on is off the edge, so the picture goes along with it.
    const wearer = watching.get(yours)?.() ?? stoodAt(yours)
    const middle = ahead + (keepingInSight(ahead, width, wearer.x) - ahead) * (shown.together ?? 0)
    const x = Math.max(left, Math.min(left + wide - width, Math.round(middle - width / 2)))
    const y = Math.max(top, Math.min(top + tall - height, Math.round(you.feet - height * 0.76)))
    brush.save()
    brush.translate(left - x, top - y)
    paint(brush, { save, ...moment, lamps: light.lamps, you: { x: Math.floor(you.x / TILE), y: Math.floor(you.feet / TILE) } })
    brush.restore()
  }
}
