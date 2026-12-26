import type { HowItWent, Save } from '@ld/little-fixing-core'
import type { Hand } from './hand'
import type { Session } from '@/game/session'
import { bigDayDone, bigDaySoFar, longTableGame, mendingGame, pancakeGame, village, wakingGame } from '@ld/little-fixing-core'

/**
 * How the robot plays each big day: every move it makes, as how it would go if it walked off after it. Somebody neat thinks,
 * somebody careless gets a few of them wrong, and somebody lazy does as little as there is to do. One line here for each day.
 */
export const BIG_DAY_HANDS: Record<string, (save: Save, hand: Hand) => HowItWent[]> = {
  'mending-morning': mendingMorning,
  'long-table': longTable,
  'waking-the-trees': wakingTheTrees,
  'pancake-race': pancakeRace,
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

/** Walks it, whichever pan. Somebody careless flips the first three the same way as each other, and somebody lazy never looks up. */
function pancakeRace(save: Save, hand: Hand): HowItWent[] {
  const flips: pancakeGame.Flip[] = []
  return pancakeGame.courseFor(save).map(({ wants }, index) => {
    const isRight = hand === 'neat' || (hand === 'careless' ? index > 2 || wants === 'low' : false)
    flips.push(pancakeGame.flipped('grip-thick', isRight, flips))
    const went = pancakeGame.wentOff('grip-thick', 'walk', flips)
    return { went, place: pancakeGame.placeOf(went) }
  })
}

/** Plays the one whose page is open. Somebody lazy wanders off half way when there is a half way to wander off from. */
export function playTheBigDay(session: Session, day: string, hand: Hand) {
  const moves = BIG_DAY_HANDS[day]!(session.getShown().save, hand)
  const last = moves.at(-1)!
  for (const how of moves.slice(0, hand === 'lazy' ? Math.ceil(moves.length / 2) : -1))
    session.act(before => ({ save: bigDaySoFar(before, day, how), says: [] }), true)
  if (hand === 'lazy' && moves.length > 1)
    return session.pressB()
  session.act(before => bigDayDone(village, before, day, last))
}
