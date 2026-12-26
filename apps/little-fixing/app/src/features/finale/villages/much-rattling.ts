import type { Save } from '@ld/little-fixing-core'
import type { DrawFinale, FinaleMoment, View, VillageFinale } from '../types'
import type { Brush } from '@/world/art/paint'
import type { Look, Person } from '@/world/art/people'
import type { Place, Sprite } from '@/world/places/types'
import { lightAt, monthOf } from '@ld/little-fixing-core'
import { picture, shade } from '@/world/art/paint'
import { paintPerson, paintPlayer } from '@/world/art/people'
import { LANE_PICTURE } from '@/world/art/villages/much-rattling/layout'
import { paintBigBell, paintBigHands, paintClockFace, paintCyril, paintDrawing, paintFlying, paintHoldingCup, paintInTheTea, paintLoft, paintRing, paintSmallHand, TEA } from '@/world/art/villages/much-rattling/the-hour'
import { paintTrainOver, TRAIN_OVER } from '@/world/art/villages/much-rattling/viaduct'
import { lane } from '@/world/places/villages/much-rattling/lane'
import { trainLight } from '@/world/places/villages/much-rattling/trains'
import { onItsDay, setStill } from '@/world/still'
import { wordsRoom } from '../types'

/** The clock strikes, and Cyril hears it. The lane is the real one, and the rest is painted for this. */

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

// ---- The lane ----

/** Where the four of you stand, in front of the tower. */
const FEET = 116
const STANDING: [who: 'Hilda' | 'Bea' | 'Cyril' | null, x: number][] = [['Hilda', 352], ['Bea', 374], ['Cyril', 397], [null, 420]]
/** Which way everybody is looking, a letter each in that order, line by line. Up is at the clock. Anybody else is looking at him. */
const LOOKS: Record<number, string> = { 0: 'uuuu', 11: 'rrul', 12: 'rrul', 13: 'rrll', 16: 'dddu' }
const WAY = { u: 'up', d: 'down', l: 'left', r: 'right' } as const satisfies Record<string, Look>
const SHUTS = { every: 3.1, lasts: 0.16 }

function everybody(line: number): Sprite[] {
  const looks = LOOKS[line] ?? LOOKS[0]!
  return STANDING.map(([who, x], index): Sprite => {
    const way = WAY[looks[index] as keyof typeof WAY]
    const person: () => Person = () => who ? paintPerson(who) : paintPlayer()
    return {
      name: `${who ?? 'you'} ${way}`,
      x,
      feet: FEET + (index % 2) * 3,
      looks: { stand: () => person()[way].stand, blink: () => person()[way].blink },
      now: ({ now, isCalm }) => !isCalm && way !== 'up' && (now + index) % SHUTS.every < SHUTS.lasts ? 'blink' : 'stand',
    }
  })
}

const FIRST_TRAIN = 1
const LAST_TRAIN = 4
/** The big one, for whichever of its two lines this is: on its way in, or the last of it going. */
const SPEED = 230
const CARRIAGES = 94
/** Six at a time are painted, and the first of them comes round again until there have been fourteen. */
function trainAt(line: number, { since, isCalm }: Pick<FinaleMoment, 'since' | 'isCalm'>): number[] {
  if (line !== FIRST_TRAIN && line !== LAST_TRAIN)
    return []
  if (isCalm)
    return line === FIRST_TRAIN ? [180] : []
  const front = line === FIRST_TRAIN ? 560 - since * SPEED : 470 - 8 * CARRIAGES - since * SPEED * 0.7
  return line === FIRST_TRAIN ? [front, front + 6 * CARRIAGES] : [front + 8 * CARRIAGES - TRAIN_OVER.width]
}
/** The first of the lines about the table you are given. */
const TABLE_LINE = 16
const TABLE = { x: 262, feet: 172 }
const PAN_SECONDS = 1.8
/** The last words are the longest, and the button comes up under them. On a small phone held upright that is this much. */
const LAST_WORDS = 132

/** The top left of what is on screen, so that somebody’s feet stand clear of the words. */
function lookingAt(view: View, x: number, feet: number, room = wordsRoom(view)) {
  const seen = view.height - room
  const [left, top] = [-LANE_PICTURE.left, -LANE_PICTURE.top]
  return {
    x: Math.max(left, Math.min(left + LANE_PICTURE.width - view.width, x - view.width / 2)),
    y: Math.max(top, Math.min(top + LANE_PICTURE.height - view.height, feet + 10 - seen)),
  }
}

/** The lane as it is at this minute, with the four of you in it and somewhere to look. */
function setLane(view: View, save: Save): DrawFinale {
  const light = lightAt(save.minute, monthOf(save.day))
  const today = onItsDay('much-rattling', lane, save)
  // The film has its own train, and its own idea of when it goes.
  const quiet = today.sprites.filter(({ name }) => !name.startsWith('train-'))
  const paints = new Map<number, ReturnType<typeof setStill>>()
  const carriages = [0, 1].map(frame => once(() => paintTrainOver(frame)))
  const behind: Pick<Sprite, 'x' | 'feet' | 'layer'> = { x: 0, feet: -72, layer: 'floor' }
  let train: number[] = []

  function placeFor(line: number) {
    const place: Place = {
      ...today,
      sprites: [
        // In front of the arches and behind the tower, where it was.
        ...[0, 1].map((half): Sprite => ({ name: `train-${half}`, ...behind, looks: frame => carriages[Number(frame)]!(), now: ({ now, isCalm }) => train[half] === undefined ? null : String(isCalm ? 0 : Math.floor(now / 0.08) % 2), at: () => ({ x: Math.round(train[half] ?? 0), y: 0 }) })),
        ...[0, 1].flatMap(half => trainLight(`light-${half}`, () => train[half] ?? null)),
        ...quiet,
        ...everybody(line),
      ],
    }
    return setStill(place, light)
  }

  const rest = lookingAt(view, 386, FEET)
  // Up at the arches, on a phone on its side. Upright they are in sight already.
  const arches = { ...rest, y: Math.max(-LANE_PICTURE.top, Math.min(rest.y, -96 - Math.round((view.height - wordsRoom(view)) / 2))) }
  const table = lookingAt(view, TABLE.x, TABLE.feet, view.height > view.width ? Math.max(LAST_WORDS, wordsRoom(view)) : undefined)

  return (brush, { line, shot, since, now, isCalm }) => {
    train = trainAt(line, { since, isCalm })
    if (!paints.has(line))
      paints.set(line, placeFor(line))
    const part = isCalm ? 1 : ease((since - 0.4) / PAN_SECONDS)
    const corner = shot === 'train' ? arches : line === TABLE_LINE ? { x: rest.x + (table.x - rest.x) * part, y: rest.y + (table.y - rest.y) * part } : rest
    brush.save()
    // The picture starts to the left of the lane’s first tile, and above it.
    brush.translate(-Math.round(corner.x + LANE_PICTURE.left), -Math.round(corner.y + LANE_PICTURE.top))
    paints.get(line)!(brush, { save, now, isCalm, lamps: light.lamps, you: { x: 0, y: 0 } })
    brush.restore()
  }
}

// ---- From close to ----

/** The middle of what is not behind the words, but never so high that the top of it goes. */
const middleOf = (view: View, least = 0) => ({ x: Math.round(view.width / 2), y: Math.max(least, Math.round((view.height - wordsRoom(view)) / 2)) })

/** Windows go across the top of the tea for a while, and then only the sky. */
const TEA_LASTS = 3.4
function setCup(view: View): DrawFinale {
  const { x, y } = middleOf(view)
  const holding = once(() => paintHoldingCup(view.width, view.height, x, y))
  return (brush, { line, since, isCalm }) => {
    brush.drawImage(holding(), 0, 0)
    const isGoing = !isCalm && line === 2 && since < TEA_LASTS
    brush.drawImage(paintInTheTea(isGoing ? since * 40 : null), x - TEA.wide / 2, y - 6 - TEA.tall / 2)
  }
}

/** The last minute, and then the hour. The big hand always did go the last bit in one jump. */
const JUMPS_AT = 1.6
function setClock(view: View, { minute }: Save): DrawFinale {
  const { x, y } = middleOf(view, 98)
  const face = once(() => paintClockFace(view.width, view.height, x, y))
  const hour = Math.round(minute / 60)
  return (brush, { since, isCalm }) => {
    brush.drawImage(face(), 0, 0)
    const isThere = isCalm || since > JUMPS_AT
    paintBigHands(brush, x, y, isThere ? hour : hour - 1, isThere ? 0 : 59)
  }
}

const SWING = { far: 17, seconds: 2.2 }
const RINGS = 3
const RING_SECONDS = 2.4
function setBell(view: View): DrawFinale {
  const { x, y } = middleOf(view, 84)
  const loft = once(() => paintLoft(view.width, view.height, x, y))
  const pigeons = [true, false].map(isUp => once(() => paintFlying(isUp)))
  return (brush, { since, isCalm }) => {
    brush.drawImage(loft(), 0, 0)
    for (let ring = 0; ring < RINGS; ring++) {
      const share = isCalm ? (ring + 0.5) / RINGS : (since / RING_SECONDS + ring / RINGS) % 1
      // The first of them starts when the bell does.
      if (isCalm || since / RING_SECONDS + ring / RINGS >= 1 || ring === 0)
        paintRing(brush, x, y + 20, share)
    }
    paintBigBell(brush, x, y, isCalm ? 0 : Math.round(Math.cos(since / SWING.seconds * Math.PI * 2) * SWING.far))
    // They had been asleep on the beam.
    for (const [index, late] of [0, 0.35].entries()) {
      const flown = Math.max(0, since - late)
      if (!isCalm && flown < 4)
        brush.drawImage(pigeons[Math.floor(flown * 7) % 2]!(), Math.round(x + 30 + index * 22 + flown * 70), Math.round(y - 92 - flown * 26 - index * 9))
    }
  }
}

const HEARS: Record<number, 'oh' | 'mine' | 'voice'> = { 7: 'oh', 9: 'mine', 10: 'voice' }
function setCyril(view: View): DrawFinale {
  const { x, y } = middleOf(view)
  const faces = new Map<string, HTMLCanvasElement>()
  return (brush, { line, now, isCalm }) => {
    const look = HEARS[line] ?? 'voice'
    const isBlinking = !isCalm && now % 3.7 < 0.16
    const key = `${look} ${isBlinking}`
    if (!faces.has(key))
      faces.set(key, paintCyril(view.width, view.height, x, y + 6, look, isBlinking))
    brush.drawImage(faces.get(key)!, 0, 0)
  }
}

/** She holds it up with both hands, as high as she can reach, with the lane behind it. */
const DRAWING = { wide: 154, tall: 170, rockers: 138, ears: 30 }
const UP_SECONDS = 0.7
const FIRST_HORSE = 14
function setHorse(view: View, behind: DrawFinale): DrawFinale {
  const { x, y } = middleOf(view)
  // On a small screen the top of the paper goes before the rockers do. They are what she is telling you about.
  const clear = view.height - wordsRoom(view) - DRAWING.rockers
  const highest = Math.max(-DRAWING.ears, Math.min(clear, Math.max(4, y - DRAWING.tall / 2)))
  const page = once(paintDrawing)
  const hands = [-1, 1].map(side => once(() => paintSmallHand(side)))
  const back = once(() => picture(view.width, view.height, (brush) => {
    behind(brush, { line: 13, shot: 'lane', since: 0, now: 0, isCalm: true })
    shade(brush, 0, 0, view.width, view.height, 0.5)
  }))
  return (brush, { line, since, isCalm }) => {
    brush.drawImage(back(), 0, 0)
    const rise = isCalm || line !== FIRST_HORSE ? 1 : ease(since / UP_SECONDS)
    const [left, top] = [x - DRAWING.wide / 2, Math.round(highest + (1 - rise) * view.height)]
    brush.drawImage(page(), left, top)
    const grip = Math.min(DRAWING.tall - 42, view.height - wordsRoom(view) - 44 - highest)
    brush.drawImage(hands[0]!(), left - 36, top + grip)
    brush.drawImage(hands[1]!(), left + DRAWING.wide - 16, top + grip)
  }
}

export const muchRattling: VillageFinale = {
  seen: {
    lane: 'The lane, under the clock tower. Hilda, Bea and Cyril are standing in the road with you, looking up.',
    train: 'The viaduct, with a long train going over it, high up behind the clock tower.',
    cup: 'A cup of tea on its saucer, in both of Hilda’s hands. Lit windows go by in the top of it, and the tea keeps perfectly still.',
    clock: 'The clock on the front of the tower. The big hand moves on to the hour.',
    bell: 'The bell at the top of the tower, swinging. Two pigeons are leaving.',
    cyril: 'Cyril, from close to, with a hand behind his ear and his eyes very bright.',
    horse: 'A drawing of a rocking horse in purple crayon, with all its sizes on, held up in two small hands.',
  },
  heard: { train: 'train', bell: 'bong' },
  over: 'Back to the lane',
  most: { width: LANE_PICTURE.width, height: LANE_PICTURE.height },
  setUp(view, save) {
    const inTheLane = setLane(view, save)
    const shots: Record<string, DrawFinale> = {
      lane: inTheLane,
      train: inTheLane,
      cup: setCup(view),
      clock: setClock(view, save),
      bell: setBell(view),
      cyril: setCyril(view),
      horse: setHorse(view, inTheLane),
    }
    return (brush: Brush, moment) => shots[moment.shot]!(brush, moment)
  },
}
