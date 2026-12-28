import type { Save, Who } from '@ld/little-fixing-core'
import type { DrawFinale, FinaleMoment, View, VillageFinale } from './types'
import type { Brush } from '@/world/art/paint'
import type { Look, Person } from '@/world/art/people'
import type { Sprite } from '@/world/places/types'
import { lightAt, monthOf } from '@ld/little-fixing-core'
import { HARBOUR_PICTURE } from '@/world/art/harbour/ground'
import { LIST, paintComing, paintHalfHandle, paintHeldOut, paintList, paintMorningSea, paintNewHandle, paintThumbs, paintTyingUp } from '@/world/art/harbour/merrin'
import { paintPerson, paintPlayer } from '@/world/art/people'
import { places } from '@/world/places'
import { onItsDay, setStill } from '@/world/still'
import { wordsRoom } from './types'

/** Merrin comes over. The quay is the real one, with everybody on it, and the rest is painted for this. */

/** Paints a thing the first time it is wanted, and keeps it for as long as the film. */
function once<Thing>(paint: () => Thing): () => Thing {
  let kept: Thing | undefined
  return () => kept ??= paint()
}
function ease(part: number) {
  const inside = Math.max(0, Math.min(1, part))
  return inside * inside * (3 - 2 * inside)
}
const middleOf = (view: View) => ({ x: Math.round(view.width / 2), y: Math.round((view.height - wordsRoom(view)) / 2) })

/** Everybody on the quay, by where their left side is and where their feet are. They are all looking at something else, until they are not. */
const LAST_PERSON = 386
const QUAY: [who: Who | null, x: number, feet: number, aside: Look][] = [
  ['Merrin', LAST_PERSON, 268, 'down'],
  [null, 378, 294, 'up'],
  ['Bex', 400, 296, 'right'],
  ['Noor', 354, 298, 'left'],
  ['Mags', 334, 292, 'left'],
  ['Wren', 422, 300, 'up'],
  ['Pat', 440, 294, 'right'],
  ['Ida', 312, 300, 'right'],
  ['Marta', 366, 312, 'down'],
  ['Dev', 390, 314, 'left'],
  ['Len', 456, 308, 'left'],
  ['Kit', 296, 312, 'left'],
  ['Arthur', 414, 318, 'right'],
]
const SHUTS = { every: 3.3, lasts: 0.16 }
/** Nobody looks at Merrin before they have said who they are. */
const LOOKS_ROUND = 4

/** The first line has a boat in it, and nobody off it yet. */
function everybody(line: number): Sprite[] {
  return QUAY.filter(([who]) => who !== 'Merrin' || line >= LOOKS_ROUND).map(([who, x, feet, aside], index): Sprite => {
    const way = line >= LOOKS_ROUND && who !== 'Merrin' ? 'up' : aside
    const person: () => Person = () => who ? paintPerson(who) : paintPlayer()
    return {
      name: `${who ?? 'you'} ${way}`,
      x,
      feet,
      looks: { stand: () => person()[way].stand, blink: () => person()[way].blink },
      now: ({ now, isCalm }) => !isCalm && way !== 'up' && (now + index * 0.7) % SHUTS.every < SHUTS.lasts ? 'blink' : 'stand',
    }
  })
}

const FEET = 302
function setQuay(view: View, save: Save): DrawFinale {
  const light = lightAt(save.minute, monthOf(save.day))
  const today = onItsDay('harbour', places.harbour, save)
  const paints = new Map<boolean, ReturnType<typeof setStill>>()
  const seen = view.height - wordsRoom(view)
  const [left, top] = [-HARBOUR_PICTURE.left, -HARBOUR_PICTURE.top]
  const corner = {
    x: Math.max(left, Math.min(left + HARBOUR_PICTURE.width - view.width, 392 - view.width / 2)),
    y: Math.max(top, Math.min(top + HARBOUR_PICTURE.height - view.height, FEET + 24 - seen)),
  }
  return (brush, { line, now, isCalm }) => {
    const hasSaid = line >= LOOKS_ROUND
    if (!paints.has(hasSaid))
      paints.set(hasSaid, setStill({ ...today, sprites: [...today.sprites, ...everybody(line)] }, light))
    brush.save()
    brush.translate(-Math.round(corner.x + HARBOUR_PICTURE.left), -Math.round(corner.y + HARBOUR_PICTURE.top))
    paints.get(hasSaid)!(brush, { save, now, isCalm, lamps: light.lamps, you: { x: 0, y: 0 } })
    brush.restore()
  }
}

/** It isn’t very fast. */
const KNOTS = 1.4
function setSea(view: View): DrawFinale {
  const horizon = Math.round((view.height - wordsRoom(view)) * 0.52)
  const sea = once(() => paintMorningSea(view.width, view.height, horizon))
  const boats = [false, true].map(isNearer => once(() => paintComing(isNearer)))
  const middle = Math.round(view.width / 2)
  return (brush, { line, since, now, isCalm }) => {
    brush.drawImage(sea(), 0, 0)
    const boat = boats[line === 0 ? 0 : 1]!()
    const along = isCalm ? 0 : Math.round(Math.min(since, 14) * KNOTS)
    const swell = isCalm ? 0 : Math.floor(now / 0.9) % 2
    const [x, y] = line === 0 ? [middle + 16 - along, horizon + 14] : [middle - 16 - along, horizon + 38]
    brush.drawImage(boat, x, y - boat.height + swell)
  }
}

/** A pull, and then another. */
const PULLS = [0.9, 2.1]
const PULL = { far: 7, lasts: 0.7 }
function setBoat(view: View): DrawFinale {
  const { x, y } = middleOf(view)
  const pictures = new Map<number, HTMLCanvasElement>()
  return (brush, { since, isCalm }) => {
    const pulled = isCalm ? 0 : Math.max(...PULLS.map(at => since < at || since > at + PULL.lasts ? 0 : Math.sin((since - at) / PULL.lasts * Math.PI)))
    const far = Math.round(pulled * PULL.far)
    if (!pictures.has(far))
      pictures.set(far, paintTyingUp(view.width, view.height, x, y, far))
    brush.drawImage(pictures.get(far)!, 0, 0)
  }
}

const FIRST_WHOLE = 8
function setHands(view: View): DrawFinale {
  const { x, y } = middleOf(view)
  const hands = once(() => paintHeldOut(view.width, view.height, x, y))
  const [half, whole] = [once(paintHalfHandle), once(paintNewHandle)]
  const thumbs = once(() => paintThumbs(48))
  return (brush, { line, shot, since, isCalm }) => {
    brush.drawImage(hands(), 0, 0)
    if (shot === 'half') {
      brush.drawImage(half(), x - 46, y - 8)
      return
    }
    // Yours goes down on top of the half, from above.
    const come = isCalm || line !== FIRST_WHOLE ? 1 : ease((since - 0.2) / 0.9)
    brush.drawImage(half(), x - 40, y + 8)
    brush.drawImage(whole(), x - 46, Math.round(y - 22 - (1 - come) * (y + 20)))
    if (come === 1)
      brush.drawImage(thumbs(), x - 58, y - 2)
  }
}

/** The list comes down, and then some more of it does. */
function setList(view: View): DrawFinale {
  const { x } = middleOf(view)
  const seen = view.height - wordsRoom(view)
  const hands = once(() => paintHeldOut(view.width, view.height, x, Math.max(20, Math.round(seen * 0.16))))
  const [list, thumbs] = [once(paintList), once(() => paintThumbs(46))]
  const top = Math.max(8, Math.round(seen * 0.12))
  return (brush, { line, since, isCalm }: FinaleMoment) => {
    brush.drawImage(hands(), 0, 0)
    const long = line === 15 && !isCalm ? Math.round(LIST.tall * (0.33 + 0.67 * ease((since - 0.5) / 1.6))) : LIST.tall
    brush.drawImage(list(), 0, LIST.tall - long, LIST.wide, long, x - LIST.wide / 2, top, LIST.wide, long)
    brush.drawImage(thumbs(), x - 56, top + 4)
  }
}

export const otherLight: VillageFinale = {
  seen: {
    sea: 'The sea on a bright morning, with one small blue boat on it, a long way out.',
    quay: 'The quay, with half the village on it, and somebody in a knitted hat at the end of the jetty.',
    boat: 'Two hands in darned blue cuffs, tying a rope to the new mooring ring.',
    half: 'The same two hands, held out. In them there is half a gate handle, worn smooth where it broke.',
    whole: 'A whole gate handle, bright blue and new, on top of the old half.',
    list: 'A long list in pencil, with a box beside everything on it. The first box has been ticked.',
  },
  heard: { sea: 'gull', boat: 'rope' },
  over: 'Back to the quay',
  most: { width: 480, height: 480 },
  setUp(view, save) {
    const hands = setHands(view)
    const shots: Record<string, DrawFinale> = { sea: setSea(view), quay: setQuay(view, save), boat: setBoat(view), half: hands, whole: hands, list: setList(view) }
    return (brush: Brush, moment) => shots[moment.shot]!(brush, moment)
  },
}
