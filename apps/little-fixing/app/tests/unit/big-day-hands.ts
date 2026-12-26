import type { HowItWent, Save } from '@ld/little-fixing-core'
import type { Hand } from './hand'
import type { Session } from '@/game/session'
import { bigDayDone, bigDaySoFar, broughtTo, clocksGame, eggGame, longTableGame, mendingGame, pancakeGame, putOnThisYear, setUps, village, wakingGame } from '@ld/little-fixing-core'
import { eggsIn, hiddenWell } from '../../../core/tests/hide-well'

/**
 * How the robot plays each big day: every move it makes, as how it would go if it walked off after it. Somebody neat thinks,
 * somebody careless gets a few of them wrong, and somebody lazy does as little as there is to do. One line here for each day.
 */
export const BIG_DAY_HANDS: Record<string, (save: Save, hand: Hand, thing?: string) => HowItWent[]> = {
  'mending-morning': mendingMorning,
  'long-table': longTable,
  'waking-the-trees': wakingTheTrees,
  'pancake-race': pancakeRace,
  'clocks-forward': oneClock,
  'egg-hunt': eggHunt,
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

/** Knocks each beat back in its own time. Somebody careless loses count of the six, twice, and somebody lazy points at the wrong one until it goes away. */
function wakingTheTrees(save: Save, hand: Hand): HowItWent[] {
  let awake = 0
  return wakingGame.treesFor(save).map(({ beat, choices }, index) => {
    const isWrong = hand === 'lazy' || (hand === 'careless' && index === 1)
    const tapped = isWrong ? choices.find(choice => choice !== beat)! : beat
    awake += wakingGame.heardAs(wakingGame.knocksAt(tapped), choices) === beat ? 1 : 0
    return { went: wakingGame.howItWent(awake), place: awake }
  })
}

/** Walks it, whichever pan. Somebody careless is not looking for the first two, and somebody lazy never looks up at all. */
function pancakeRace(save: Save, hand: Hand): HowItWent[] {
  const flips: pancakeGame.Flip[] = []
  return pancakeGame.courseFor(save).map((_, index) => {
    const isRight = hand === 'neat' || (hand === 'careless' && index > 1)
    flips.push(pancakeGame.flipped('grip-thick', isRight, flips))
    const went = pancakeGame.wentOff('grip-thick', 'walk', flips)
    return { went, place: pancakeGame.placeOf(went) }
  })
}

/** Hides all twelve where each of the three has said that they will look. Anybody else puts one in each place they come to. */
function eggHunt(save: Save, hand: Hand): HowItWent[] {
  const brought = broughtTo(save, 'egg-hunt')
  const old = eggGame.stillOut(save)
  const places = eggGame.PLACES.map(({ id }) => id).filter(id => id !== old?.place)
  const hidden = hand === 'neat' ? hiddenWell(save, brought) : eggsIn(brought).map((kind, index) => ({ kind, place: places[index]! }))
  return hidden.map((_, index) => eggGame.howItWent(eggGame.hunt(save, hidden.slice(0, index + 1), old)))
}

/** Puts on whichever it is standing at, a button at a time, the way it says. Somebody careless has pressed everything first, to see. */
function oneClock(save: Save, hand: Hand, thing?: string): HowItWent[] {
  if (!thing)
    return []
  let toy = clocksGame.startToy(save, thing as clocksGame.AnyClockId)
  if (hand === 'careless')
    toy = toy.moves.reduce(clocksGame.pressed, toy)
  for (let move = clocksGame.nextMove(toy); move; move = clocksGame.nextMove(toy))
    toy = clocksGame.pressed(toy, move)
  return [clocksGame.withOneOn(save, toy.id)]
}

/** How many clocks each of them has had enough after. Somebody neat does the lot. */
const ENOUGH: Record<Hand, number> = { neat: clocksGame.CLOCKS.length, careless: 6, lazy: 1 }

/** One of the places in a day that is all over the village, and then on to the next, or tells whoever runs it that it will do. */
function playOnePlace(session: Session, day: string, hand: Hand, thing?: string) {
  const save = () => session.getShown().save
  for (const how of BIG_DAY_HANDS[day]!(save(), hand, thing))
    session.act(before => ({ save: bigDaySoFar(before, day, how), says: [] }), true)
  if (putOnThisYear(save()).length < ENOUGH[hand] && clocksGame.stillToFind(save()).length > 0)
    return session.closePage()
  session.act(before => bigDayDone(village, before, day, clocksGame.asItStands(before)))
}

/** Plays the one whose page is open. Somebody lazy wanders off half way when there is a half way to wander off from. */
export function playTheBigDay(session: Session, day: string, hand: Hand, thing?: string) {
  if (setUps[day]!.isAllOver)
    return playOnePlace(session, day, hand, thing)
  const moves = BIG_DAY_HANDS[day]!(session.getShown().save, hand)
  const last = moves.at(-1)!
  for (const how of moves.slice(0, hand === 'lazy' ? Math.ceil(moves.length / 2) : -1))
    session.act(before => ({ save: bigDaySoFar(before, day, how), says: [] }), true)
  if (hand === 'lazy' && moves.length > 1)
    return session.pressB()
  session.act(before => bigDayDone(village, before, day, last))
}
