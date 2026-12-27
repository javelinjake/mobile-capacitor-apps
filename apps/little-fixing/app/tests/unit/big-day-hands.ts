import type { HowItWent, Save } from '@ld/little-fixing-core'
import type { Hand } from './hand'
import type { Session } from '@/game/session'
import { bigDayDone, bigDaySoFar, bonfireGame, christmasGame, FOR_A_BIG_DAY, lanternGame, longestNightGame, longTableGame, mendingGame, printCopy, toMakeForADay, village, whyNotSale } from '@ld/little-fixing-core'

/**
 * How the robot plays each big day: every move it makes, as how it would go if it walked off after it. Somebody neat thinks,
 * somebody careless gets a few of them wrong, and somebody lazy does as little as there is to do. One line here for each day.
 */
export const BIG_DAY_HANDS: Record<string, (save: Save, hand: Hand) => HowItWent[]> = {
  'mending-morning': mendingMorning,
  'long-table': longTable,
  'lantern-walk': lanternWalk,
  'bonfire-night': bonfireNight,
  'longest-night': longestNight,
  'christmas-dinner': christmasDinner,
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

/** Somebody neat takes one out of the folder, and somebody careless lights it with nothing on it. */
function lanternWalk(save: Save, hand: Hand): HowItWent[] {
  const lantern = hand === 'careless' ? lanternGame.EMPTY_PANE : lanternGame.pictureOf(lanternGame.picturesFor(save)[0]!)
  return [{ went: 'left', lantern }, { went: lanternGame.howItShines(lantern), lantern }]
}

/** Somebody neat puts out what the five of them have asked for, and somebody careless leaves the lot to Kit. */
function bonfireNight(save: Save, hand: Hand): HowItWent[] {
  const [box, wishes] = [bonfireGame.boxFor(save), bonfireGame.wishesFor(save)]
  const order = hand === 'neat' ? pleasing(box, wishes) : bonfireGame.filledIn(save, box, bonfireGame.NOTHING_OUT)
  return [{ went: 'left', answer: bonfireGame.asBookmark(order) }, { went: bonfireGame.howItWent(wishes, order) }]
}

/** Somebody neat puts the top on and goes straight up the hill, and somebody lazy goes round and hears everybody first. */
function longestNight(save: Save): HowItWent[] {
  return [{ went: 'early', told: 'Bex' }, { went: longestNightGame.howItEnds(village, save) }]
}

/** Somebody neat always finds the worst answer there is, and somebody careless says the first thing on the list. */
function christmasDinner(save: Save, hand: Hand): HowItWent[] {
  const said: christmasGame.Ending[] = []
  const moves = christmasGame.crackersToday(village, save).map(({ endings }): HowItWent => {
    said.push(hand === 'neat' ? 'groan' : endings[0]!)
    return { went: 'left', answer: christmasGame.asBookmark(said) }
  })
  return [...moves, { went: christmasGame.howItWent(said), place: christmasGame.groansIn(said) }]
}

/** Tries things, a tube at a time, and takes them out again when somebody can no longer have what they wanted. */
export function pleasing(box: readonly bonfireGame.Kind[], wishes: readonly bonfireGame.Wish[], order = bonfireGame.NOTHING_OUT): bonfireGame.Order {
  const at = order.indexOf(null)
  if (at < 0)
    return order
  for (const kind of bonfireGame.KINDS) {
    const next = bonfireGame.putIn(box, order, at, kind)
    if (next === order || wishes.some(wish => bonfireGame.isGranted(wish, next) === false))
      continue
    const whole = pleasing(box, wishes, next)
    if (!whole.includes(null))
      return whole
  }
  return order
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

/** Puts on something for a big day, when there is one to make and this printer can. Says whether it did. */
export function printForTheDay(session: Session, printer: string): boolean {
  const { save } = session.getShown()
  const forTheDay = toMakeForADay(save).find(({ id }) => !whyNotSale(village, save, printer, id))
  if (forTheDay)
    session.act(from => printCopy(village, from, printer, forTheDay.id, FOR_A_BIG_DAY))
  return forTheDay !== undefined
}
