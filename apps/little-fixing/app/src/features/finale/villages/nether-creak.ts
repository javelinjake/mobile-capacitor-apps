import type { Save } from '@ld/little-fixing-core'
import type { DrawFinale, FinaleMoment, View, VillageFinale } from '../types'
import type { Brush } from '@/world/art/paint'
import type { Look, Person } from '@/world/art/people'
import type { Place, Sprite } from '@/world/places/types'
import { lightAt, monthOf } from '@ld/little-fixing-core'
import { wearing } from '@/world/art/kit/months'
import { picture, shade } from '@/world/art/paint'
import { paintPerson, paintPlayer } from '@/world/art/people'
import { FERRY, POND_PICTURE } from '@/world/art/villages/nether-creak/layout'
import { BIG_FRAMES, FROG_DRAWING, paintBigFrog, paintBigWheel, paintFall, paintFrogDrawing, paintFrogWater, paintHill, paintLedge, paintOskHand, paintWheelSide, paintWire } from '@/world/art/villages/nether-creak/the-turning'
import { dressOf } from '@/world/dress'
import { netherCreak as places } from '@/world/places/villages/nether-creak'
import { onItsDay, setStill } from '@/world/still'
import { wordsRoom } from '../types'

/** The sluice goes up, and everything that ever turned joins in, one after another. The rooms are the real ones. The wheel, the frogs and the wire are painted for this. */

/** Paints a thing the first time it is wanted, and keeps it for as long as the film. */
function once<Thing>(paint: () => Thing): () => Thing {
  let kept: Thing | undefined
  return () => kept ??= paint()
}

/** Slow to start and slow to stop. */
function ease(part: number) {
  const inside = Math.max(0, Math.min(1, part))
  return inside * inside * (3 - 2 * inside)
}

type Name = 'Perpetua' | 'Osk' | 'Jory' | null
const paintSomebody = (who: Name): Person => who ? paintPerson(who) : paintPlayer()

// ---- The real rooms ----

interface Spot { x: number, feet: number }

/** Until the third picture of it, the wheel is only wet. */
const isStill = (shot: string) => shot === 'sluice' || shot === 'wheel'
/** The same evening with the sluice shut, so that none of it has started. */
const beforeIt = (save: Save): Save => ({ ...save, seen: save.seen.filter(id => id !== 'nether-creak-mended'), fitted: { ...save.fitted, 'mill-wheel': { ...save.fitted['mill-wheel']!, day: save.day } } })

/** The top left of what is on screen, with this spot in the middle of it and clear of the words. A room smaller than the screen is in the middle of that. */
function lookingAt(view: View, { picture: { x, y, width, height } }: Place, { x: middle, feet }: Spot) {
  const seen = view.height - wordsRoom(view)
  const inside = (at: number, from: number, room: number, screen: number) => room <= screen ? from - Math.round((screen - room) / 2) : Math.max(from, Math.min(from + room - screen, at))
  return { x: inside(middle - view.width / 2, x, width, view.width), y: height <= seen ? y - Math.round((seen - height) / 2) : Math.max(y, Math.min(y + height - seen, feet - seen * 0.68)) }
}

interface RoomShot {
  /** Where to look, and where to have got to by the end of it. */
  from: Spot
  to?: Spot
  /** How long that takes. */
  seconds?: number
  /** Anybody who has been put there for this. */
  people?: Sprite[]
}

function somebody(name: string, who: Name, way: Look, { x, feet }: Spot, at?: Sprite['at']): Sprite {
  const person = once(() => paintSomebody(who))
  return { name, x, feet, looks: { stand: () => person()[way].stand, blink: () => person()[way].blink }, now: ({ now, isCalm }) => !isCalm && way !== 'up' && (now + x) % 3.1 < 0.16 ? 'blink' : 'stand', at }
}

/** Once round in this many seconds, holding on. */
const RIDE = 4.2
const ROUNDABOUT = { x: 577, feet: 256 }
const CORNERS = ['right', 'down', 'left', 'up'] as const
function riding(): Sprite {
  const person = once(() => paintPerson('Jory'))
  const angle = ({ now, isCalm }: { now: number, isCalm: boolean }) => isCalm ? Math.PI / 2 : now / RIDE * Math.PI * 2
  return {
    name: 'riding',
    x: ROUNDABOUT.x,
    feet: ROUNDABOUT.feet + 0.5,
    looks: look => person()[look as Look].stand,
    now: moment => CORNERS[Math.round(angle(moment) / (Math.PI / 2)) % 4]!,
    at: moment => ({ x: Math.round(Math.cos(angle(moment)) * 15), y: Math.round(-19 + Math.sin(angle(moment)) * 7) }),
  }
}

const CROSSING_SECONDS = 9
/** In front of the wheel, all looking up at it. */
const BY_THE_WHEEL = [somebody('Perpetua', 'Perpetua', 'up', { x: 448, feet: 116 }), somebody('Osk', 'Osk', 'up', { x: 468, feet: 120 }), somebody('Jory', 'Jory', 'up', { x: 489, feet: 116 }), somebody('you', null, 'up', { x: 509, feet: 120 })]
const TALKING = [somebody('Perpetua', 'Perpetua', 'left', { x: 474, feet: 128 }), somebody('Osk', 'Osk', 'right', { x: 452, feet: 128 }), somebody('Jory', 'Jory', 'down', { x: 498, feet: 124 }), somebody('you', null, 'up', { x: 486, feet: 150 })]

/** A room as it is at this minute, with somewhere to look and perhaps somewhere to look next. */
function setRoom(view: View, save: Save, room: keyof typeof places, { from, to = from, seconds = 3, people = [] }: RoomShot): DrawFinale {
  const light = lightAt(save.minute, monthOf(save.day))
  const place = onItsDay(room, places[room], save)
  const paint = once(() => setStill({ ...place, sprites: [...place.sprites, ...people] }, light))
  const [start, end] = [lookingAt(view, place, from), lookingAt(view, place, to)]
  const first = beforeIt(save)
  return (brush, { shot, since, now, isCalm }) => {
    const part = isCalm ? 1 : ease((since - 0.3) / seconds)
    brush.save()
    brush.translate(-Math.round(start.x + (end.x - start.x) * part - place.picture.x), -Math.round(start.y + (end.y - start.y) * part - place.picture.y))
    paint()(brush, {
      save: isStill(shot) ? first : save,
      now,
      isCalm,
      lamps: light.lamps,
      you: { x: 0, y: 0 },
      // It sets off by itself, with nobody on it. It is having the time of its life.
      ...shot === 'ferry' && { ferry: { x: FERRY.goes * (isCalm ? 0.5 : ease(since / CROSSING_SECONDS + 0.12)), y: 0 } },
    })
    brush.restore()
  }
}

// ---- From close to ----

/** Out of doors is in the colours of the month here too. */
type Wears = (paint: () => HTMLCanvasElement) => HTMLCanvasElement

/** The middle of what is not behind the words. */
const middleOf = (view: View) => ({ x: Math.round(view.width / 2), y: Math.round((view.height - wordsRoom(view)) / 2) })

/** Seconds from one paddle to the next once it is going, and how long it takes to get there. */
const PADDLE_SECONDS = 1.1
const STARTS_AT = 0.9
const WARMS_UP = 5
/** How many paddles have gone by. It is a very slow start: a creak, a stop, and then it goes. */
function gone(since: number) {
  const run = Math.max(0, since - STARTS_AT)
  return run < WARMS_UP ? run ** 2 / (2 * WARMS_UP * PADDLE_SECONDS) : (run - WARMS_UP / 2) / PADDLE_SECONDS
}

function setWheel(view: View, wears: Wears): DrawFinale {
  const { x } = middleOf(view)
  const seen = view.height - wordsRoom(view)
  // As big as there is room for, with a bit of sky, and the four of you standing underneath.
  const size = Math.min(230, Math.round(Math.min(view.width * 1.06, seen * 0.86)))
  const y = Math.round(seen * 0.5) + 2
  const ledge = Math.min(seen - 14, y + Math.round(size / 2) + 4)
  const back = once(() => wears(() => paintWheelSide(view.width, view.height, x, y, size)))
  const boards = once(() => paintLedge(view.width))
  const wheels = Array.from({ length: BIG_FRAMES }, (_, frame) => once(() => paintBigWheel(size, frame)))
  const people = (['Perpetua', 'Osk', 'Jory', null] as const).map(who => once(() => paintSomebody(who)))
  return (brush, { shot, since, now, isCalm }) => {
    brush.drawImage(back(), 0, 0)
    const frame = shot === 'turning' && !isCalm ? Math.floor(gone(since) * BIG_FRAMES) % BIG_FRAMES : 0
    brush.drawImage(wheels[frame]!(), x - Math.floor(size / 2), y - Math.floor(size / 2))
    paintFall(brush, x, y, size, shot === 'turning' ? now + 2 : since, isCalm)
    brush.drawImage(boards(), 0, ledge)
    people.forEach((person, index) => brush.drawImage(person().up.stand, Math.round(x - 46 + index * 26), ledge + 8 - 26 + index % 2 * 4))
  }
}

/** Four in a row, or six with the phone on its side. On a small phone the pads touch, and nobody is behind the words. */
function setFrogs(view: View): DrawFinale {
  const seen = view.height - wordsRoom(view)
  const across = view.width > view.height ? 6 : 4
  const rows = 12 / across
  const [wide, tall] = [view.width / across, Math.min(58, seen / rows)]
  const top = Math.round((seen - tall * rows) / 2)
  const paints = Array.from({ length: 12 }, (_, frog) => [false, true].map(isShut => once(() => paintBigFrog(frog, isShut))))
  return (brush, { since, now, isCalm }) => {
    paintFrogWater(brush, view.width, view.height, isCalm ? 0 : now * 7)
    paints.forEach((frog, index) => {
      // Up they come, one at a time, for as long as it takes to count them.
      const up = isCalm ? 1 : Math.min(1, Math.max(0, (since - index * 0.16) * 5))
      if (up === 0)
        return
      const isBlinking = !isCalm && (now + index * 0.71) % 3.3 < 0.15
      const [column, row] = [index % across, Math.floor(index / across)]
      brush.globalAlpha = up
      brush.drawImage(frog[isBlinking ? 1 : 0]!(), Math.round(wide * (column + 0.5) - 23 + (row % 2 === 0 ? -3 : 3)), Math.round(top + tall * (row + 0.5) - 21 + (1 - up) * 8))
      brush.globalAlpha = 1
    })
  }
}

const UP_SECONDS = 0.7
/** The line that the drawing comes up on. */
const FIRST_FROG = 14
/** The dial and the sizes under it have to stay clear of the words. */
const DIAL_ENDS = 148
function setDrawing(view: View, behind: DrawFinale): DrawFinale {
  const { x, y } = middleOf(view)
  const seen = view.height - wordsRoom(view)
  const highest = Math.max(-30, Math.min(seen - DIAL_ENDS, Math.max(4, y - FROG_DRAWING.tall / 2)))
  const page = once(paintFrogDrawing)
  const hands = [-1, 1].map(side => once(() => paintOskHand(side)))
  const back = once(() => picture(view.width, view.height, (brush) => {
    behind(brush, { line: 11, shot: 'village', since: 0, now: 0, isCalm: true })
    shade(brush, 0, 0, view.width, view.height, 0.5)
  }))
  return (brush, { line, since, isCalm }) => {
    brush.drawImage(back(), 0, 0)
    const rise = isCalm || line !== FIRST_FROG ? 1 : ease(since / UP_SECONDS)
    const [left, top] = [x - FROG_DRAWING.wide / 2, Math.round(highest + (1 - rise) * view.height)]
    brush.drawImage(page(), left, top)
    const grip = Math.min(FROG_DRAWING.tall - 44, seen - 46 - highest)
    brush.drawImage(hands[0]!(), left - 34, top + grip)
    brush.drawImage(hands[1]!(), left + FROG_DRAWING.wide - 18, top + grip)
  }
}

const ALONG_SECONDS = 5
function setWire(view: View, wears: Wears): DrawFinale {
  const ground = Math.round((view.height - wordsRoom(view)) * 0.62)
  const hill = once(() => wears(() => paintHill(view.width, view.height, ground)))
  return (brush, { now, isCalm }) => {
    brush.drawImage(hill(), 0, 0)
    paintWire(brush, view.width, ground, isCalm ? 0.17 : now / ALONG_SECONDS % 1)
  }
}

export const netherCreak: VillageFinale = {
  seen: {
    sluice: 'The side of the mill. Perpetua, Osk and Jory are standing with you under the big wheel, and the gate beside it is going up.',
    wheel: 'The mill wheel, from close to, with all its paddles. Water is coming over the top of it. It is not moving.',
    turning: 'The mill wheel, from close to, turning, with the four of you looking up at it.',
    stones: 'Inside the mill. The big gear is going round, and so are the stones. Flour is coming down the spout.',
    churn: 'Inside the mill. The butter churn is turning, with nobody near it.',
    loom: 'Inside the ferry house. The loom is going up and down by itself, with a scarf coming out of it.',
    gramophone: 'Inside the ferry house. The gramophone is playing.',
    ferry: 'The pond. The ferry is going across the middle of it with nobody on.',
    roundabout: 'The roundabout, going round, with Jory on it.',
    village: 'All of Nether Creak from above: the pond, the wheel, the duck on its post and the roundabout, all turning.',
    morning: 'The three of them and you, beside the mill. The wheel is going round behind you.',
    frogs: 'Twelve frogs on twelve lily pads, in rows, all looking the same way.',
    frog: 'A drawing of a frog with a dial in the middle, with all the sizes on, held up in two wet sleeves.',
    wire: 'A line of poles over a hill, with a wire on them, going down to your own village by the sea.',
  },
  heard: { turning: 'mill-wheel', ferry: 'winding' },
  over: 'Back to the pond',
  most: { width: POND_PICTURE.width, height: POND_PICTURE.height },
  setUp(view, save) {
    const wears: Wears = paint => wearing(dressOf('nether-creak', save), paint)
    const wheel = setWheel(view, wears)
    // From the duck on its post, over the water, to the wheel: on a phone held upright no one place has all of it in.
    const village = setRoom(view, save, 'nether-creak', { from: { x: 160, feet: 225 }, to: { x: 500, feet: 130 }, seconds: 5, people: TALKING })
    const shots: Record<string, DrawFinale> = {
      sluice: setRoom(view, save, 'nether-creak', { from: { x: 482, feet: 116 }, people: BY_THE_WHEEL }),
      wheel,
      turning: wheel,
      stones: setRoom(view, save, 'mill', { from: { x: 60, feet: 0 } }),
      churn: setRoom(view, save, 'mill', { from: { x: 60, feet: 0 }, to: { x: 172, feet: 30 } }),
      loom: setRoom(view, save, 'ferry-house', { from: { x: 206, feet: 0 } }),
      gramophone: setRoom(view, save, 'ferry-house', { from: { x: 206, feet: 0 }, to: { x: 104, feet: 0 } }),
      ferry: setRoom(view, save, 'nether-creak', { from: { x: 230, feet: 208 }, to: { x: 330, feet: 208 } }),
      roundabout: setRoom(view, save, 'nether-creak', { from: { x: 584, feet: 250 }, people: [riding()] }),
      village,
      morning: setRoom(view, save, 'nether-creak', { from: { x: 500, feet: 130 }, people: TALKING }),
      frogs: setFrogs(view),
      frog: setDrawing(view, village),
      wire: setWire(view, wears),
    }
    return (brush: Brush, moment: FinaleMoment) => shots[moment.shot]!(brush, moment)
  },
}
