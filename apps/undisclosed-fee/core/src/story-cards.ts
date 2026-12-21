import type { GameConfig, SigningBand, StoryCardType } from './config'
import type { MissView } from './misses'
import type { PanicReason } from './play'

// The full-time story cards: short lines about the day, made from simple rules over the league's signings. Only
// members who have finished are looked at, so the cards change as mates finish and never give away an answer to
// someone yet to play (the reveal is locked for them anyway).

export interface CardSigning {
  index: number
  personId: string | null
  /** How the person is said in a sentence: "Shearer", "Tugay". */
  personShort: string | null
  personName: string | null
  fee: number
  band: SigningBand
  panic: PanicReason | null
  /** The miss for a panic buy, when known: its joke goes on the panic-buy card. */
  miss?: MissView | null
}

export interface CardMember {
  userId: string
  name: string
  totalSpend: number
  signings: CardSigning[]
}

export interface StoryCard {
  type: StoryCardType
  priority: number
  /** Two lines for the two broadcast bars: who, then what. */
  lines: [string, string]
  /** The members the card is about. */
  people: string[]
}

export interface StoryInput {
  /** Members who have finished the day. */
  finished: CardMember[]
  questionsPerDay: number
  /** Consecutive daily wins per member, today included when today is decided. */
  streaks?: ReadonlyMap<string, number>
  /** Who led the week table before today and who leads it now, and how many days of the week are left. */
  weekLeader?: { before: string | null, after: string | null, daysLeft: number }
  config: GameConfig
}

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const word = (n: number) => WORDS[n] ?? String(n)

/** "£0", "£4m", "£107m", "£1,250m". */
export function formatFee(millions: number): string {
  return millions === 0 ? '£0' : `£${millions.toLocaleString('en-GB')}m`
}

/** "Rich", "Rich and Jake", "Rich, Jake and Tom". */
export function joinNames(names: string[]): string {
  if (names.length <= 1)
    return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

function card(type: StoryCardType, lines: [string, string], people: string[], config: GameConfig): StoryCard {
  return { type, priority: config.storyCards.priority[type], lines, people }
}

function sameAnswers(finished: CardMember[], index: number): Map<string, CardMember[]> {
  const groups = new Map<string, CardMember[]>()
  for (const member of finished) {
    const signing = member.signings.find(s => s.index === index)
    if (!signing?.personId)
      continue
    groups.set(signing.personId, [...(groups.get(signing.personId) ?? []), member])
  }
  return groups
}

function shoutCards(input: StoryInput): StoryCard[] {
  const { finished, questionsPerDay, config } = input
  let same: { members: CardMember[], signing: CardSigning } | null = null
  let minds: { members: CardMember[], signing: CardSigning } | null = null
  for (let index = 0; index < questionsPerDay; index++) {
    for (const members of sameAnswers(finished, index).values()) {
      const signing = members[0]!.signings.find(s => s.index === index)!
      if (finished.length >= 3 && members.length === finished.length) {
        minds ??= { members, signing }
        continue
      }
      if (members.length >= 2 && (!same || members.length > same.members.length || (members.length === same.members.length && signing.fee > same.signing.fee)))
        same = { members, signing }
    }
  }
  const cards: StoryCard[] = []
  if (same) {
    const names = joinNames(same.members.map(m => m.name))
    const verb = same.members.length === 2 ? 'both' : 'all'
    const tail = same.signing.band === 'panic' ? `${input.config.misses.copy['joint-bid'].tag}. ${formatFee(same.signing.fee)} each.` : `${formatFee(same.signing.fee)} each.`
    cards.push(card('same-shout', [`${names} ${verb}`, `went ${same.signing.personShort}. ${tail}`], same.members.map(m => m.userId), config))
  }
  if (minds)
    cards.push(card('great-minds', [`All ${word(minds.members.length)} of you`, `said ${minds.signing.personShort}. Nobody is special.`], minds.members.map(m => m.userId), config))
  return cards
}

function moneyCards(input: StoryInput): StoryCard[] {
  const { finished, config } = input
  const cards: StoryCard[] = []
  const valid = finished.flatMap(member => member.signings.filter(s => s.band !== 'panic' && s.personId).map(signing => ({ member, signing })))

  const free = valid.find(({ signing }) => signing.fee === 0)
  if (free)
    cards.push(card('free-transfer', [`${free.member.name}. Free transfer.`, `${free.signing.personShort}. Nobody saw that coming.`], [free.member.userId], config))

  const paid = valid.filter(({ signing }) => signing.fee > 0 && signing.fee < config.bands[0]!.fee)
  paid.sort((a, b) => a.signing.fee - b.signing.fee)
  const bargain = paid[0]
  if (bargain && (!free || bargain.member.userId !== free.member.userId))
    cards.push(card('bargain', [`${bargain.member.name} found`, `${bargain.signing.personName} for ${formatFee(bargain.signing.fee)}.`], [bargain.member.userId], config))

  if (finished.length >= 2) {
    const big = [...finished].sort((a, b) => b.totalSpend - a.totalSpend)[0]!
    const second = [...finished].sort((a, b) => b.totalSpend - a.totalSpend)[1]!
    if (big.totalSpend > second.totalSpend)
      cards.push(card('splashed', [`${big.name} spent ${formatFee(big.totalSpend)}.`, 'Someone hide the chequebook.'], [big.userId], config))
  }

  const panicky = finished
    .map(member => ({ member, panics: member.signings.filter(s => s.band === 'panic') }))
    .filter(entry => entry.panics.length > 0)
    .sort((a, b) => b.panics.length - a.panics.length)[0]
  if (panicky) {
    const first = panicky.panics[0]!
    const count = panicky.panics.length
    const joke = first.miss?.line ?? (first.panic === 'wrong' ? 'Wrong.' : '')
    const lines: [string, string] = count > 1
      ? [`${panicky.member.name} made ${word(count)} panic buys.`, `${formatFee(count * config.panicFee)} on nothing.`]
      : first.panic === 'skip'
        ? [`${panicky.member.name} let the intern sign question ${first.index + 1}.`, `${joke} ${formatFee(config.panicFee)} panic buy.`.trim()]
        : first.panic === 'timeout'
          ? [`${panicky.member.name} froze on question ${first.index + 1}.`, `${joke} ${formatFee(config.panicFee)} panic buy.`.trim()]
          : [`${panicky.member.name} went ${first.personShort} on question ${first.index + 1}.`, `${joke} ${formatFee(config.panicFee)}.`]
    cards.push(card('panic-buy', lines, [panicky.member.userId], config))
  }
  return cards
}

function loneWolf(input: StoryInput): StoryCard | null {
  const { finished, questionsPerDay, config } = input
  if (finished.length < 3)
    return null
  for (let index = 0; index < questionsPerDay; index++) {
    const right = finished.filter(member => member.signings.some(s => s.index === index && s.band !== 'panic'))
    if (right.length === 1)
      return card('lone-wolf', [`Only ${right[0]!.name}`, `had an answer for question ${index + 1}.`], [right[0]!.userId], config)
  }
  return null
}

function tableCards(input: StoryInput): StoryCard[] {
  const { finished, streaks, weekLeader, config } = input
  const cards: StoryCard[] = []
  const names = new Map(finished.map(member => [member.userId, member.name]))
  if (weekLeader?.after && weekLeader.after !== weekLeader.before && names.has(weekLeader.after)) {
    const left = weekLeader.daysLeft
    const when = left === 0 ? 'on the last day.' : left === 1 ? 'with a day left.' : `with ${word(left)} days left.`
    cards.push(card('table-move', [`${names.get(weekLeader.after)} goes top`, when], [weekLeader.after], config))
  }
  if (streaks) {
    const best = [...streaks.entries()].filter(([id, count]) => count >= config.storyCards.runLength && names.has(id)).sort((a, b) => b[1] - a[1])[0]
    if (best)
      cards.push(card('on-a-run', [`${names.get(best[0])} has won`, `${word(best[1])} days running.`], [best[0]], config))
  }
  return cards
}

/** The day's story cards, best first, at most `storyCards.max`. Fewer when not enough happened. */
export function storyCards(input: StoryInput): StoryCard[] {
  if (input.finished.length === 0)
    return []
  const all = [...tableCards(input), ...shoutCards(input), ...moneyCards(input)]
  const wolf = loneWolf(input)
  if (wolf)
    all.push(wolf)
  all.sort((a, b) => b.priority - a.priority)
  return all.slice(0, input.config.storyCards.max)
}

/** Consecutive days won, counting back from the most recent decided day. `winners` is newest first. */
export function winStreak(userId: string, winners: ReadonlyArray<readonly string[]>): number {
  let count = 0
  for (const day of winners) {
    if (!day.includes(userId))
      break
    count += 1
  }
  return count
}
