import type { HowItWent, Save } from '@ld/little-fixing-core'
import type { Hand } from './hand'
import type { Session } from '@/game/session'
import { bigDayDone, bigDaySoFar, feteGame, longTableGame, marrowGame, mendingGame, regattaGame, setUps, village } from '@ld/little-fixing-core'

/**
 * How the robot plays each big day: every move it makes, as how it would go if it walked off after it. Somebody neat thinks,
 * somebody careless gets a few of them wrong, and somebody lazy does as little as there is to do. One line here for each day.
 */
export const BIG_DAY_HANDS: Record<string, (save: Save, hand: Hand) => HowItWent[]> = {
  'mending-morning': mendingMorning,
  'long-table': longTable,
  'fete': fete,
  'regatta': regatta,
  'marrow-show': marrowShow,
}

function mendingMorning(save: Save, hand: Hand): HowItWent[] {
  let right = 0
  return mendingGame.mendingMorningFor(save).map((thing, index) => {
    const isWrong = hand === 'lazy' || (hand === 'careless' && index % 3 === 0)
    right += mendingGame.isReadRight(thing, { broke: thing.broke, plastic: isWrong ? village.plastics.find(({ id }) => id !== thing.plastic)!.id : thing.plastic }) ? 1 : 0
    return { went: mendingGame.howItWent(right), place: right }
  })
}

/** Puts under each table what it needs, and somebody careless forgets the one that needed the most. */
function longTable(save: Save, hand: Hand): HowItWent[] {
  const row = longTableGame.longTableFor(save)
  const ringed = row.needs.map(() => ({ went: 'left' }))
  if (hand === 'neat')
    return [...ringed, { went: 'gravy' }]
  const poured = longTableGame.pour(longTableGame.topsOf(row, row.needs.with(row.needs.indexOf(Math.max(...row.needs)), 0)))
  return [...ringed, { went: 'spilt', place: poured.at + 1, answer: poured.at === row.bet && !poured.isOver ? 'kit' : 'nobody' }]
}

/** A rosette at each stall for thinking, one at the cushion for somebody careless, and the coconut for somebody who does not look. */
function fete(save: Save, hand: Hand): HowItWent[] {
  const { cushionFor, hooplaFor, howItWent, inRings, isNearest, LONGEST, RING, STALLS, STEADY, throwFor, throwRing } = feteGame
  const cushion = cushionFor(save)
  const game = hooplaFor(save)
  const over = [0, 1, 2].filter(peg => throwRing(game, hand === 'neat' ? throwFor(game, peg) : { left: 0, hard: 1 }, STEADY, []).peg === peg).length
  const won = { length: isNearest(cushion, hand === 'lazy' ? LONGEST : inRings(cushion.long) * RING), hoopla: over >= feteGame.FOR_A_ROSETTE, bear: hand === 'neat' }
  return STALLS.map((_, index) => howItWent(Object.fromEntries(STALLS.slice(0, index + 1).map(stall => [stall, won[stall] ? 'won' : 'lost']))))
}

/** Asks Mags and looks at the flag. Somebody careless puts the nut anywhere and the sail half out, and somebody lazy hopes. */
function regatta(save: Save, hand: Hand): HowItWent[] {
  const { bestFor, HULLS, howItWent, regattaFor, SAILS, sailFor, WEIGHTS } = regattaGame
  const day = regattaFor(save)
  const best = bestFor(day.water)
  const wrong = { hull: HULLS.find(hull => hull !== best.hull)!, weight: WEIGHTS.find(weight => weight !== best.weight)! }
  const sails = day.winds.map(wind => hand === 'neat' ? sailFor(wind) : hand === 'careless' ? 'half' : SAILS.find(sail => sail !== sailFor(wind))!)
  return sails.map((_, heat) => howItWent(save, day, hand === 'neat' ? best : hand === 'careless' ? { ...best, weight: wrong.weight } : wrong, sails.slice(0, heat + 1)))
}

/** Does the sum for all six, and says so. Somebody careless gives the rosettes to the three biggest, and somebody lazy measures one. */
function marrowShow(save: Save, hand: Hand): HowItWent[] {
  const { helpedIn, howItWent, inAll, LEFT, rightOrder, ROSETTES, showFor } = marrowGame
  const show = showFor(save)
  const biggest = show.map((_, at) => at).toSorted((one, other) => inAll(show[other]!.sizes) - inAll(show[one]!.sizes)).slice(0, ROSETTES)
  const judging = hand === 'neat' ? { rosettes: rightOrder(show), marked: helpedIn(show), isSaid: true } : { rosettes: biggest, marked: [], isSaid: false }
  return [LEFT, LEFT, howItWent(show, judging)]
}

/**
 * Plays the one whose page is open. Somebody lazy wanders off half way when there is a half way to wander off from. One with
 * something in more than one place would only be there still, so they do the rest of that as badly as they began it.
 */
export function playTheBigDay(session: Session, day: string, hand: Hand) {
  const moves = BIG_DAY_HANDS[day]!(session.getShown().save, hand)
  const last = moves.at(-1)!
  const isHalfWay = hand === 'lazy' && moves.length > 1 && !setUps[day]!.isAllOver
  for (const how of moves.slice(0, isHalfWay ? Math.ceil(moves.length / 2) : -1))
    session.act(before => ({ save: bigDaySoFar(before, day, how), says: [] }), true)
  if (isHalfWay)
    return session.pressB()
  session.act(before => bigDayDone(village, before, day, last))
}
