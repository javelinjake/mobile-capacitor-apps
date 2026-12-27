import type { Delivery, FinishId, PlasticId, Save, Slip, Village } from '@ld/little-fixing-core'
import { billFor, comesAt, comesOn, dayName, finishCalled, hasCablePost, onTheStep, onTheWay, pounds, printsInASpool, spoolsOn, whenItIs, whyNotOrder } from '@ld/little-fixing-core'

/** What the slip for the van and the parcel on the step say. The rules do the sums. */

const spools = (count: number) => `${count} ${count === 1 ? 'spool' : 'spools'}`

/** One spool out of a parcel. */
export interface Spooled {
  /** Its own in this parcel: "spool-PLA 2" is the second of that sort. */
  id: string
  /** The icon it is drawn with. */
  icon: string
  /** "PLA", or "Silk". */
  name: string
  prints: number
}

/** Everything in a parcel, a spool at a time, in the order of the rack. */
export function spoolsIn(village: Village, save: Pick<Save, 'rewards'>, { spools: plain, finishes = {} }: Pick<Delivery, 'spools' | 'finishes'>): Spooled[] {
  const each = (count: number, spool: Omit<Spooled, 'id'>) => Array.from({ length: count }, (_, index) => ({ id: `${spool.icon} ${index + 1}`, ...spool }))
  return [
    ...village.plastics.flatMap(({ id }) => each(plain[id] ?? 0, { icon: `spool-${id}`, name: id, prints: printsInASpool(save) })),
    ...village.finishes.flatMap(({ id, name }) => each(finishes[id] ?? 0, { icon: `spool-${id}`, name, prints: village.rules.finishes.printsInASpool })),
  ]
}

const list = (names: string[]) => names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0] ?? ''

/** "2 spools of PLA, 1 of ASA and 3 of silk". */
export function contents(village: Village, save: Pick<Save, 'rewards'>, delivery: Pick<Delivery, 'spools' | 'finishes'>): string {
  const all = spoolsIn(village, save, delivery)
  const names = [...new Set(all.map(({ name }) => name))]
  return list(names.map((name, index) => {
    const count = all.filter(spool => spool.name === name).length
    const called = village.finishes.some(finish => finish.name === name) ? name.toLowerCase() : name
    return `${index === 0 ? spools(count) : count} of ${called}`
  }))
}

/** When it would come if you ordered now, first thing on the page. */
export function whenItComes(village: Village, save: Save): string {
  const day = comesOn(village, save)
  if (hasCablePost(save))
    return day === save.day ? 'Order by five, and it’s on your step at seven this evening.' : 'The last basket’s gone. Order now, and it’s on your step at seven tomorrow evening.'
  return day === save.day + 1
    ? 'Order by five, and it’s on your step at seven tomorrow.'
    : `The van’s gone for today. Order now, and it’s on your step at seven on ${dayName(day)}.`
}

/** What has come and what is still to, so that nobody orders it twice. */
export function alreadyOrdered(village: Village, save: Save): { id: string, words: string }[] {
  return [
    ...onTheStep(save).slice(0, 1).map(({ id }) => ({ id, words: 'There’s a parcel on your step now.' })),
    ...onTheWay(save).map(delivery => ({ id: delivery.id, words: `Coming ${whenItIs(save.day, delivery)}: ${contents(village, save, delivery)}.` })),
  ]
}

/** What it leaves you better off by. Nothing until there are enough to order, and a finish has no other price to be less than. */
function savingWords(village: Village, slip: Slip): string {
  const { saves, van } = billFor(village, slip)
  const isEnough = spoolsOn(slip) % village.rules.deliveries.spoolsGoIn === 0
  const plain = Object.values(slip.spools).reduce((sum, some) => sum + some, 0)
  if (!isEnough)
    return ''
  if (plain === 0)
    return ' No counter sells these.'
  if (plain < spoolsOn(slip))
    return ` The plain ${plain === 1 ? 'one’s' : 'ones are'} ${pounds(saves + van)} less than over a counter.`
  return saves > 0 ? ` That’s ${pounds(saves)} less than over a counter.` : ''
}

/** Who is bringing it, at the top of the slip. */
export const broughtBy = (save: Pick<Save, 'rewards'>) => hasCablePost(save) ? 'Post by cable car' : 'Pat’s van'

/** The bill, over the buttons. Nothing asked for yet, it says how the van works. */
export function billWords(village: Village, save: Pick<Save, 'rewards'>, slip: Slip): string {
  const { spoolsGoIn, mostSpools, vanCosts } = village.rules.deliveries
  const carrier = hasCablePost(save) ? 'basket' : 'van'
  const count = spoolsOn(slip)
  if (count === 0)
    return `Spools go in ${spoolsGoIn === 3 ? 'threes' : `lots of ${spoolsGoIn}`}, any mix. The ${carrier}’s ${pounds(vanCosts)}, however many.`
  const bill = billFor(village, slip)
  const full = count === mostSpools ? ' That’s a full slip.' : ''
  return `${spools(count)}, ${pounds(bill.spools)}, and ${pounds(bill.van)} for the ${carrier}.${savingWords(village, slip)}${full}`
}

const NUMBERS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const inWords = (count: number) => NUMBERS[count] ?? String(count)
const capital = (words: string) => `${words[0]!.toUpperCase()}${words.slice(1)}`

/** What the button at the foot says, and whether there is anything to press it for. */
export function orderButton(village: Village, save: Save, slip: Slip): { words: string, under: string, isReady: boolean } {
  const { spoolsGoIn } = village.rules.deliveries
  const reason = whyNotOrder(village, save, slip)
  const count = spoolsOn(slip)
  const { altogether } = billFor(village, slip)
  switch (reason) {
    case null: return { words: `Order, ${pounds(altogether)}`, under: `Comes ${whenItIs(save.day, comesAt(village, save))}`, isReady: true }
    case 'not-in-threes': {
      const more = spoolsGoIn - count % spoolsGoIn
      return { words: `${capital(inWords(more))} more`, under: `${more === 1 ? 'makes' : 'make'} ${inWords(count + more)}`, isReady: false }
    }
    case 'money': return { words: `${pounds(altogether - save.cash)} short`, under: `It’s ${pounds(altogether)} altogether`, isReady: false }
    default: return { words: `Pick ${inWords(spoolsGoIn)}`, under: 'Any mix', isReady: false }
  }
}

/** One more or one fewer of something, as long as there is room on it. The very same slip when it cannot be. */
export function changed(village: Village, slip: Slip, what: { plastic: PlasticId } | { finish: FinishId }, by: 1 | -1): Slip {
  const isFull = by === 1 && spoolsOn(slip) >= village.rules.deliveries.mostSpools
  const now = ('plastic' in what ? slip.spools[what.plastic] : slip.finishes[what.finish]) ?? 0
  if (isFull || now + by < 0)
    return slip
  return 'plastic' in what
    ? { ...slip, spools: { ...slip.spools, [what.plastic]: now + by } }
    : { ...slip, finishes: { ...slip.finishes, [what.finish]: now + by } }
}

/** "6 prints left", or "None left". */
export const left = (prints: number) => prints === 0 ? 'None left' : `${prints} ${prints === 1 ? 'print' : 'prints'} left`

/** What a plastic costs this way, and what it would over the counter. */
export const priceWords = (byVan: number, village: Village, plastic: PlasticId) => `${pounds(byVan)}, not ${pounds(village.plastics.find(({ id }) => id === plastic)!.costs)}`

/** What is special about a finish, and its price. */
export function finishWords(village: Village, id: FinishId): string {
  const { costs = 0, inShort } = finishCalled(village, id)
  return `${pounds(costs)}. ${inShort}`
}
