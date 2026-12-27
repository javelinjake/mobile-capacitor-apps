import type { FinishId, Printer, Save, Who } from '@ld/little-fixing-core'
import type { Session } from '@/game/session'
import { BEST_ANSWER, cardSeenTo, copyKey, findItem, FOR_THE_STALL, hasHadTheirs, hasStall, isInReach, ownPrinters, presentTaken, printCopy, printing, readyFor, stallClosed, stallDay, standOf, uses, village, whyNotSale, wishers, wishOf } from '@ld/little-fixing-core'

/**
 * For the robot that gives things away: it prints whatever anybody would love, takes it to them under its arm, and sees to
 * the cards on the notice board. All of it the way the pages do.
 */

interface Wanted {
  item: string
  finish?: FinishId
  count: number
}
interface Wish extends Wanted { who: Who }

/** What is still to be given that there is a drawing of. */
function wishes(save: Save): Wish[] {
  return wishers(village).filter(who => !hasHadTheirs(save, who)).flatMap((who) => {
    const { design, in: finish } = wishOf(village, who)!
    return save.designs.includes(design) ? [{ item: design, finish, count: 1, who }] : []
  })
}
/** One of each drawing, for the table on a Saturday. */
const forTheTable = (save: Save): Wanted[] => hasStall(save) ? save.designs.map(item => ({ item, count: 1 })) : []
const inTheBox = (save: Save, item: string, finish?: FinishId) => (save.stock[copyKey({ item, finish })] ?? 0) + (save.giving.underArm === copyKey({ item, finish }) ? 1 : 0)
const readyCards = (save: Save) => save.cards.filter(card => readyFor(save, card) >= card.count)

export function createGivingHand(session: Session) {
  /** The next thing this printer could make for somebody. */
  function toPrint(now: Save, { id, kind }: Printer): Wanted | undefined {
    if (kind === 'travelling')
      return undefined
    const coming = (item: string) => printing(now).filter(print => print.for === FOR_THE_STALL && print.part === item).length
    return [...wishes(now), ...now.cards.filter(card => readyFor(now, card) + coming(card.item) < card.count), ...forTheTable(now)].find(({ item, finish, count }) =>
      inTheBox(now, item, finish) + coming(item) < count && (!finish || now.finishes[finish] >= uses(findItem(village, item))) && !whyNotSale(village, now, id, item, finish))
  }

  /** On the printer’s page. False when there is nothing for anybody. */
  function print(printer: string): boolean {
    const wanted = toPrint(session.save, session.save.printers.find(({ id }) => id === printer)!)
    if (!wanted)
      return false
    session.act(before => printCopy(village, before, printer, wanted.item, FOR_THE_STALL, wanted.finish))
    return true
  }

  /** On the page of drawings: whatever is wanted that there is one of. */
  function takeOne() {
    const [ready] = wishes(session.save).filter(({ item, finish }) => session.save.stock[copyKey({ item, finish })])
    if (ready)
      session.act(before => presentTaken(village, before, copyKey({ item: ready.item, finish: ready.finish })), true)
    session.closePage()
  }

  /** On the page of the notice board. */
  function seeToCards() {
    for (const { id } of readyCards(session.save))
      session.act(before => ({ ...cardSeenTo(village, before, id), says: [] }), true)
    session.closePage()
  }

  /** Everybody gets the answer they came for. */
  const mindTheStall = () => session.act((before) => {
    const evening = stallDay(village, before)
    return stallClosed(village, before, evening, evening.talkers.map(({ kind }) => BEST_ANSWER[kind]))
  })

  /** What to do about it next, away from the printers. */
  function errand(): { page: 'drawings' } | { who: Who } | { thing: 'noticeboard' } | { printer: number } | null {
    const { save } = session
    const { underArm } = save.giving
    const about = wishes(save).filter(({ who }) => isInReach(village, save, who))
    const taker = about.find(({ item, finish }) => copyKey({ item, finish }) === underArm)
    if (taker)
      return { who: taker.who }
    if (about.some(({ item, finish }) => save.stock[copyKey({ item, finish })]))
      return { page: 'drawings' }
    if (readyCards(save).length > 0)
      return { thing: 'noticeboard' }
    const printer = ownPrinters(save).findIndex(one => !one.job && toPrint(save, one))
    return printer === -1 ? null : { printer: standOf(save, printer) }
  }

  return { toPrint, print, takeOne, seeToCards, mindTheStall, errand }
}
