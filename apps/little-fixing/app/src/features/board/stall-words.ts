import type { Answer, Copy, Customer, Pitch, Talker } from '@ld/little-fixing-core'
import type { Evening } from '@/game/evening'
import { aCopy, answer, copyKey, copyName, dayName, fill, find, findItem, finishCalled, hasStory, isSaturday, pounds, readCopy, village } from '@ld/little-fixing-core'

/** The evening in words. What people say is the story’s; this puts the things and the prices in. */

/** Where it is, for somebody who cannot see the picture. */
export const SEEN: Partial<Record<Pitch['area'], string>> = {
  'pier': 'Your stall on the pier with the lights on.',
  'much-rattling': 'Your table in the lane at Much Rattling, outside the tea room.',
}

/** When nobody wanted anything. It has not happened to anyone yet. */
export function unsold(day: number): { title: string, words: string } {
  return { title: isSaturday(day) ? 'Nobody, tonight.' : 'Nobody, today.', words: `It all goes back in the box for next ${dayName(day)}.` }
}

/** What is in their hand, in the middle of a sentence. */
const heldUp = ({ item, finish }: Copy) => aCopy(findItem(village, item), finish && finishCalled(village, finish))

/** What they say as they pick it up, and what you see them do. */
export function asking({ says, does }: Customer, { price, ...copy }: Talker): { says: string, does: string } {
  const about = { thing: heldUp(copy), price: pounds(price) }
  return { says: fill(says, about), does: fill(does, about) }
}

/** What they say to your answer, and where that leaves the thing. */
export function replying(customer: Customer, talker: Talker, says: Answer): { says: string, leaves: string } {
  const { bought, paid } = answer(village, talker, says)
  const about = { thing: heldUp(talker), price: pounds(talker.price), who: hasStory(village, talker.item) ? find(village, talker.item).who : '' }
  if (says === 'whose' && bought)
    return { says: fill(customer.whose, about), leaves: `Sold, for ${pounds(paid)}. A friend will be ordering one on Monday.` }
  return bought
    ? { says: fill(customer.yes, about), leaves: `Sold, for ${pounds(paid)}.` }
    : { says: fill(customer.no, about), leaves: 'It goes back on the table.' }
}

export interface TallyLine { id: string, words: string, money: string }

/** The whole evening, added up: everybody who stopped to talk, then what went without a word. */
export function tally({ stall, people, answers, takings }: Evening): TallyLine[] {
  const talked = stall.talkers.map((talker, index) => ({ talker, name: people[index]!.name, sale: answer(village, talker, answers[index] ?? 'ticket') }))
  const paid = talked.reduce((sum, { sale }) => sum + sale.paid, 0)
  return [
    ...talked.map(({ talker, sale }) => ({ id: `talked-${talker.index}`, words: copyName(village, talker), money: sale.bought ? pounds(sale.paid) : 'not sold' })),
    ...(stall.quietly.length > 0 && takings ? [{ id: 'quietly', words: `${stall.quietly.length} more, while you talked`, money: pounds(takings.money - paid) }] : []),
  ]
}

/** Somewhere on the table: the copy that is there, as the box keeps it, or null once it has gone. */
export type Spot = string | null

/**
 * The table, a spot for everything you brought out. The things that go quietly go a few at a time while you talk, and
 * what you are being asked about is in somebody’s hand: `held` is whose. Turned down, it goes back to its own spot.
 */
export function onTheTable({ stall, answers, takings }: Evening, held: number | null): Spot[] {
  const share = takings ? 1 : answers.length / stall.talkers.length
  const isGone = (talker: Talker) => (talker.index < answers.length || takings !== null) && answer(village, talker, answers[talker.index] ?? 'ticket').bought
  const talked = stall.talkers.map(talker => ({ item: copyKey(talker), isHere: talker.index !== held && !isGone(talker) }))
  const quietly = stall.quietly.map((item, index) => ({ item, isHere: index >= Math.floor(stall.quietly.length * share) }))
  return [...talked, ...quietly]
    .sort((one, two) => one.item.localeCompare(two.item))
    .map(({ item, isHere }) => isHere ? item : null)
}

/** The same, for somebody who cannot see it: "Cable clips (3), Radio knob". */
export function tableWords(spots: readonly Spot[]): string {
  const items = spots.filter(item => item !== null)
  const names = [...new Set(items)].map((item) => {
    const count = items.filter(other => other === item).length
    return `${copyName(village, readCopy(item))}${count > 1 ? ` (${count})` : ''}`
  })
  return names.length > 0 ? names.join(', ') : 'nothing left'
}
