import type { DrawFinale, FinaleMoment, View, VillageFinale } from '../types'
import type { Brush } from '@/world/art/paint'
import type { Sprite } from '@/world/places/types'
import { wearing } from '@/world/art/kit/months'
import { picture, shade } from '@/world/art/paint'
import { CAR, CLIMB, DOCK, FAR_LIGHT, PLATFORM_PICTURE } from '@/world/art/villages/great-wobbling/layout'
import { BIG_MARBLE, BOAT_DRAWING, paintBigMarble, paintBoards, paintBoatDrawing, paintDotsHand, paintDownTheCable, paintGoatsHead, paintOtherSide, paintTwinsHand } from '@/world/art/villages/great-wobbling/standing-still'
import { dressOf } from '@/world/dress'
import { greatWobbling as places } from '@/world/places/villages/great-wobbling'
import { ease, once, setRoom, somebody } from '../set-room'
import { wordsRoom } from '../types'

/** A marble goes down on the deck, and everything that ever leaned stops, one thing after another. The rooms are the real ones. The marble, the boat and the way home are painted for this. */

const middleOf = (view: View) => ({ x: Math.round(view.width / 2), y: Math.round((view.height - wordsRoom(view)) / 2) })

// ---- The marble ----

/** Seconds until it is let go of, and until the hand has gone. */
const LETS_GO = 0.9
const HAS_GONE = 1.6
/** The line that the goat comes to see on. */
const GOAT = 3

function setMarble(view: View): DrawFinale {
  const { x } = middleOf(view)
  const seen = view.height - wordsRoom(view)
  const boots = Math.round(Math.min(130, seen * 0.42))
  const y = Math.round(boots + (seen - boots) * 0.5 - BIG_MARBLE / 2)
  const [boards, marble, hand] = [once(() => paintBoards(view.width, view.height, boots)), once(paintBigMarble), once(paintDotsHand)]
  const goat = [false, true].map(isChewing => once(() => paintGoatsHead(isChewing)))
  return (brush, { shot, line, since, now, isCalm }) => {
    brush.drawImage(boards(), 0, 0)
    brush.drawImage(marble(), x - BIG_MARBLE / 2, y)
    if (line === 0 && !isCalm && since < HAS_GONE) {
      const up = ease((since - LETS_GO) / (HAS_GONE - LETS_GO)) * (y + 20)
      brush.drawImage(hand(), x - 26, Math.round(y - 134 - up))
    }
    if (shot === 'still' && line === GOAT) {
      const inside = isCalm ? 1 : ease(since / 1.1)
      brush.drawImage(goat[!isCalm && now % 1 < 0.5 ? 1 : 0]!(), Math.round(-86 + inside * Math.min(86, x - BIG_MARBLE / 2 - 4)), y - 34)
    }
  }
}

// ---- Coming level ----

/** From right over on one side to the middle, a bit past it, and back. */
function settles(from: number, seconds: number) {
  return ({ since, isCalm }: FinaleMoment) => {
    const part = since / seconds
    return { lean: isCalm || part >= 1 ? 0 : from * (1 - part) * Math.cos(part * Math.PI * 3.5) }
  }
}

// ---- The car ----

/** All four of you, holding on to the one strap, on the floor of a car that is somewhere else every time you look. */
function squashedIn(): Sprite[] {
  const at: Sprite['at'] = ({ car }) => ({ x: car?.x ?? 0, y: (car?.y ?? 0) - CAR.floor })
  return ([['Stan', -13], ['Dot', 13], ['Morwenna', -4], [null, 5]] as const).map(([who, x], index) => somebody(`in-${who ?? 'you'}`, who, 'down', { x: DOCK.x + x, feet: DOCK.feet - 0.3 + index * 0.01 }, at))
}
const UP_SECONDS = 9
function goingUp({ since, isCalm }: FinaleMoment) {
  const up = isCalm ? 0.4 : ease(since / UP_SECONDS + 0.06)
  return { car: { x: Math.round(CLIMB.x * up), y: Math.round(CLIMB.y * up), tilt: 0 } }
}

// ---- The drawing, and the way home ----

/** The line that the drawing comes up on. */
const UNFOLDS = 15
/** What has to stay clear of the words: the boat, and how it folds. */
const FOLDS_END = 150
function setBoat(view: View, behind: DrawFinale): DrawFinale {
  const { x, y } = middleOf(view)
  const { wide, tall } = BOAT_DRAWING
  const seen = view.height - wordsRoom(view)
  const highest = Math.max(-20, Math.min(seen - FOLDS_END, Math.max(4, y - tall / 2)))
  const page = once(paintBoatDrawing)
  const hands = ([-1, 1] as const).map(side => once(() => paintTwinsHand(side)))
  const back = once(() => picture(view.width, view.height, (brush) => {
    behind(brush, { line: UNFOLDS - 1, shot: 'lighthouse', since: 0, now: 0, isCalm: true })
    shade(brush, 0, 0, view.width, view.height, 0.45)
  }))
  return (brush, { line, since, isCalm }) => {
    brush.drawImage(back(), 0, 0)
    const rise = isCalm || line !== UNFOLDS ? 1 : ease(since / 0.7)
    const [left, top] = [x - wide / 2, Math.round(highest + (1 - rise) * view.height)]
    brush.drawImage(page(), left, top)
    const grip = Math.min(tall - 44, seen - 46 - highest)
    brush.drawImage(hands[0]!(), left - 34, top + grip)
    brush.drawImage(hands[1]!(), left + wide - 18, top + grip)
  }
}

/** Up on the seat, with their backs to you: far enough up for their collars to show, or they are two grey stones. */
const sitting: Sprite['at'] = () => ({ x: 0, y: -21 })

const DOWN_SECONDS = 8
function setPost(view: View, wears: (paint: () => HTMLCanvasElement) => HTMLCanvasElement): DrawFinale {
  const ground = Math.round((view.height - wordsRoom(view)) * 0.8)
  const hill = once(() => wears(() => paintOtherSide(view.width, view.height, ground)))
  return (brush, { now, isCalm }) => {
    brush.drawImage(hill(), 0, 0)
    paintDownTheCable(brush, view.width, ground, isCalm ? 0.5 : ease(now / DOWN_SECONDS % 1.15))
  }
}

export const greatWobbling: VillageFinale = {
  seen: {
    marble: 'The boards of the deck, from close to. There are four pairs of boots round a blue marble.',
    still: 'The same boards, the same boots, and the same marble. It has not moved.',
    level: 'The front of the café. In the sign, which is a spirit level, the bubble is in the middle.',
    trolley: 'The front of the platform. Your workbench is on its rail outside the café, and it has stopped.',
    cafe: 'Inside The Spirit Level. Stan and Dot are at the counter, and the cups over it are hanging straight.',
    car: 'The cable car, going up the mountain with the four of you in it.',
    top: 'The top station, with you, Stan, Dot and Morwenna looking over the edge. A long way down there are three decks and a red roof.',
    lighthouse: 'The view from the top: hills behind hills, then the sea, and a very small lighthouse.',
    boat: 'A drawing of a boat with a sail, with its size on and how it folds, held up by Stan and Dot.',
    post: 'The other side of the mountain in the evening. A basket is going down a cable to your own house by the sea.',
  },
  heard: { level: 'leaning', car: 'cable-car' },
  over: 'Back to the platform',
  most: { width: PLATFORM_PICTURE.width, height: PLATFORM_PICTURE.height },
  setUp(view, save) {
    const marble = setMarble(view)
    const lighthouse = setRoom(view, save, 'top-station', places['top-station'], {
      from: { x: 312, feet: 200 },
      // On a short screen the seat goes out of the picture, and never the lighthouse.
      to: { x: FAR_LIGHT.x, feet: Math.min(150, FAR_LIGHT.y - 24 + (view.height - wordsRoom(view)) * 0.68) },
      people: [somebody('Stan', 'Stan', 'up', { x: 300, feet: 190 }, sitting), somebody('Dot', 'Dot', 'up', { x: 324, feet: 190 }, sitting), somebody('Morwenna', 'Morwenna', 'up', { x: 272, feet: 190 }), somebody('you', null, 'up', { x: 352, feet: 190 })],
    })
    const shots: Record<string, DrawFinale> = {
      marble,
      still: marble,
      level: setRoom(view, save, 'great-wobbling', places['great-wobbling'], { from: { x: 359, feet: 96 }, with: settles(1, 3) }),
      trolley: setRoom(view, save, 'great-wobbling', places['great-wobbling'], { from: { x: 250, feet: 262 }, to: { x: 372, feet: 262 }, takes: 2, with: settles(-1, 2.6) }),
      cafe: setRoom(view, save, 'spirit-level', places['spirit-level'], {
        from: { x: 128, feet: 40 },
        people: [somebody('Dot', 'Dot', 'right', { x: 118, feet: 36 }), somebody('Stan', 'Stan', 'left', { x: 146, feet: 36 })],
        with: moment => moment.line > 6 ? { lean: 0 } : settles(1, 4)(moment),
      }),
      car: setRoom(view, save, 'great-wobbling', places['great-wobbling'], { from: { x: DOCK.x, feet: 110 }, to: { x: DOCK.x + CLIMB.x, feet: -170 }, takes: UP_SECONDS * 0.9, people: squashedIn(), with: goingUp }),
      top: setRoom(view, save, 'top-station', places['top-station'], {
        from: { x: 216, feet: 190 },
        to: { x: 216, feet: 262 },
        people: [somebody('Stan', 'Stan', 'down', { x: 184, feet: 214 }), somebody('Dot', 'Dot', 'down', { x: 206, feet: 216 }), somebody('Morwenna', 'Morwenna', 'down', { x: 160, feet: 212 }), somebody('you', null, 'down', { x: 230, feet: 214 })],
      }),
      lighthouse,
      boat: setBoat(view, lighthouse),
      post: setPost(view, paint => wearing(dressOf('great-wobbling', save), paint)),
    }
    return (brush: Brush, moment: FinaleMoment) => shots[moment.shot]!(brush, moment)
  },
}
