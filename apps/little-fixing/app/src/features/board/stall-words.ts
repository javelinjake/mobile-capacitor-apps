import type { Answer, Copy, Customer, Pitch, Sale, Save, Talker } from '@ld/little-fixing-core'
import type { Evening } from '@/game/evening'
import { aCopy, answer, BEST_ANSWER, copyKey, copyName, copySells, dayName, fifthOff, fill, find, findItem, finishCalled, hasHadTheirs, hasStory, isDesign, isSaturday, pounds, readCopy, salePlastic, stallSells, tellsAFriend, toPutOut, village, whyNotThat, wishers } from '@ld/little-fixing-core'

/** The evening in words. What people say is the story’s; this puts the things and the prices in. */

/** Where it is, for somebody who cannot see the picture. */
export const SEEN: Partial<Record<Pitch['area'], string>> = {
  'pier': 'Your stall on the pier with the lights on.',
  'street': 'Your table on Pat’s step, outside the post office.',
  'much-rattling': 'Your table in the lane at Much Rattling, outside the tea room.',
}

/** When nobody wanted anything. It has not happened to anyone yet. */
export function unsold(day: number): { title: string, words: string } {
  return { title: isSaturday(day) ? 'Nobody, tonight.' : 'Nobody, today.', words: `It all goes back in the box for next ${dayName(day)}.` }
}

/** Something out of the box, in the middle of a sentence. */
const heldUp = ({ item, finish }: Copy) => aCopy(findItem(village, item), finish && finishCalled(village, finish))
/** And at the start of one, for whoever opens with it: "Ah. A bee in silk." */
const capitals = (words: string) => words.replace(/(^|[.?!] )([a-z])/g, (_, before: string, letter: string) => `${before}${letter.toUpperCase()}`)

/** What they say as they pick it up, and what you see them do. */
export function asking({ says, does }: Customer, copy: Copy): { says: string, does: string } {
  const about = { thing: heldUp(copy) }
  return { says: capitals(fill(says, about)), does: capitals(fill(does, about)) }
}

/** The four things you can say, always in the same order and the same places. */
export function answersFor({ item, price }: Pick<Talker, 'item' | 'price'>): { says: Answer, words: string, isNoUse: boolean }[] {
  const isSomebodys = hasStory(village, item)
  return [
    { says: 'ticket', words: `Keep to ${pounds(price)}`, isNoUse: false },
    { says: 'fifth-off', words: `Call it ${pounds(fifthOff(price))}`, isNoUse: false },
    { says: 'whose', words: isSomebodys ? 'Whose it was' : 'Nobody’s yet', isNoUse: !isSomebodys },
    { says: 'show', words: 'How it works', isNoUse: false },
  ]
}

/** What else went because of what you said, after the price of it all. */
function andTheRest(talker: Talker, others: Sale['others']): string {
  if (talker.kind === 'unsure')
    return others.length === 1 ? ' Somebody was watching.' : ' There was nearly a queue.'
  const [{ key }] = others as [Sale['others'][number]]
  return key === copyKey(talker) ? '' : ` The other one’s ${heldUp(readCopy(key))}.`
}

/** What they say to your answer, and where that leaves the thing. */
export function replying({ best, other }: Customer, talker: Talker, says: Answer): { says: string, leaves: string } {
  const { bought, paid, others } = answer(village, talker, says)
  const about = { thing: heldUp(talker), who: hasStory(village, talker.item) ? find(village, talker.item).who : '' }
  const words = fill(says === BEST_ANSWER[talker.kind] ? best : other, about)
  if (!bought)
    return { says: words, leaves: 'It goes back on the table.' }
  if (tellsAFriend(village, talker, says))
    return { says: words, leaves: `Sold, for ${pounds(paid)}. A friend will be ordering one on Monday.` }
  if (others.length > 0) {
    const all = paid + others.reduce((sum, sale) => sum + sale.paid, 0)
    return { says: words, leaves: `${others.length === 1 ? 'Two' : 'Three'} sold, for ${pounds(all)}.${andTheRest(talker, others)}` }
  }
  // They wanted two, and there was only the one left.
  return { says: words, leaves: `Sold, for ${pounds(paid)}.${talker.kind === 'bargain' ? ' The second one will have to wait for you to make it.' : ''}` }
}

/** What there is to know about a thing that its name and its price do not say. */
function aboutIt(save: Save, key: string): string {
  const { item } = readCopy(key)
  return [
    isDesign(village, item) ? 'you drew it' : '',
    hasStory(village, item) ? `like ${find(village, item).who}’s` : '',
    salePlastic(village, save, item) === 'TPU' && !readCopy(key).finish ? 'bendy' : '',
  ].filter(Boolean).map(about => `, ${about}`).join('')
}

/** What there is to put at the front: one of everything that is going out, and all that anybody could want to know about it. */
export const toPutAtTheFront = (save: Save): Choice[] => toChooseFrom(save).filter(({ isOut }) => isOut).map(choice => ({ ...choice, words: `${choice.words}${aboutIt(save, choice.key)}` }))

/** And where that leaves the one you put there. */
export function leftAtTheFront(save: Save, { stall }: Evening): string {
  if (stall.front)
    return `Sold, for ${pounds(stall.front.paid)}, before anybody else has got their glasses on.`
  const not = whyNotThat(village, save, stall)
  return `It stays where it is.${not ? ` ${not.why} ${capitals(heldUp(readCopy(not.instead)))} would have done nicely.` : ''}`
}

export interface TallyLine { id: string, words: string, money: string }

/** The whole evening, added up: everybody who stopped to talk, then what went without a word. */
export function tally({ stall, answers, takings }: Evening): TallyLine[] {
  const talked = stall.talkers.map((talker) => {
    const { bought, paid, others } = answer(village, talker, answers[talker.index] ?? 'ticket')
    return { talker, bought, others, all: paid + others.reduce((sum, sale) => sum + sale.paid, 0) }
  })
  const { front } = stall
  const paid = talked.reduce((sum, { all }) => sum + all, front?.paid ?? 0)
  return [
    ...front ? [{ id: 'front', words: `${copyName(village, readCopy(front.key))}, at the front`, money: pounds(front.paid) }] : [],
    ...talked.map(({ talker, bought, others, all }) => ({
      id: `talked-${talker.index}`,
      words: `${copyName(village, talker)}${others.length > 0 ? `, and ${others.length} more` : ''}`,
      money: bought ? pounds(all) : 'not sold',
    })),
    ...(stall.quietly.length > 0 && takings ? [{ id: 'quietly', words: `${stall.quietly.length} more, while you talked`, money: pounds(takings.money - paid) }] : []),
  ]
}

/** One kind of thing in the box, and whether it goes out. */
export interface Choice { key: string, name: string, words: string, isOut: boolean }

/** Everything there is to choose from, by name. */
export function toChooseFrom({ stock, keptBack }: Pick<Save, 'stock' | 'keptBack'>): Choice[] {
  return Object.keys(stock).filter(key => stock[key]! > 0).map((key) => {
    const copy = readCopy(key)
    return { key, name: copyName(village, copy), words: `${stock[key]} in the box, ${pounds(copySells(village, copy))}`, isOut: !keptBack.includes(key) }
  }).sort((one, two) => one.name.localeCompare(two.name))
}

/** One of your drawings, while there is still somebody who has not had what they would love. Whether it is the right one is for you to work out. */
export const mightBeAPresent = (save: Save, key: string): boolean => isDesign(village, readCopy(key).item) && wishers(village).some(who => !hasHadTheirs(save, who))

/** Said over the list: that a present is easily sold, or how much there is room for once there is more than that. */
export function roomFor(save: Save): string {
  if (toPutOut(save).some(key => mightBeAPresent(save, key)))
    return 'Is any of it a present? Press what you’d sooner keep, and it stays in the box.'
  const holds = stallSells(save)
  const out = toPutOut(save).reduce((sum, key) => sum + save.stock[key]!, 0)
  return out > holds ? `There’s room for ${holds}. You’ll put one of each out first.` : 'What you put out has a lot to do with who stops.'
}

/** Somewhere on the table: the copy that is there, as the box keeps it, or null once it has gone. */
export type Spot = string | null

/**
 * The table, a spot for everything you brought out. The things that go quietly go a few at a time while you talk, and
 * what you are being asked about is in somebody’s hand: `held` is whose. Turned down, it goes back to its own spot.
 */
export function onTheTable({ stall, answers, takings }: Evening, held: number | null): Spot[] {
  const share = takings ? 1 : answers.length / stall.talkers.length
  const talked = stall.talkers.flatMap((talker) => {
    const isOver = talker.index < answers.length || takings !== null
    const { bought, others } = answer(village, talker, answers[talker.index] ?? 'ticket')
    return [
      { item: copyKey(talker), isHere: talker.index !== held && !(isOver && bought) },
      ...talker.others.map(item => ({ item, isHere: !(isOver && others.length > 0) })),
    ]
  })
  const quietly = stall.quietly.map((item, index) => ({ item, isHere: index >= Math.floor(stall.quietly.length * share) }))
  const front = stall.front ? [{ item: stall.front.key, isHere: false }] : []
  return [...front, ...talked, ...quietly]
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
