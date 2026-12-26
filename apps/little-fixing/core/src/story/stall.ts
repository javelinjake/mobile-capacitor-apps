import type { Save, Village } from '../rules/types'
import type { Customer } from './types'
import { pitchToday } from '../rules/stall'
import { villageStories } from './villages'
import { after } from './when'

/**
 * Who stops to talk at the Saturday stall. `{thing}` is always one of something ("a music box key", "a set of cup
 * hooks"), so "it" is right in every line: `aThing` makes it, and `whoStops` picks who.
 */
export const customers: Customer[] = [
  {
    id: 'ines',
    name: 'Ines',
    says: 'Is that {thing}?',
    does: 'She has turned it over four times. The ticket says {price}.',
    yes: 'Good. I’d already decided where it goes.',
    no: 'No. But I’ll write down that I nearly did.',
    whose: 'It was made for {who}? Then that’s the whole reason to have one. Yes, please.',
  },
  {
    id: 'cagoule',
    name: 'A man in a cagoule',
    says: 'I’ve been looking for {thing} since Easter.',
    does: 'He’s patting all his pockets. He has a lot of pockets. The ticket says {price}.',
    yes: 'Here. It’s all there. Some of it’s damp.',
    no: 'I’ll keep looking. I quite enjoy the looking.',
    whose: 'I know {who}! We’ve never spoken! Wrap it up!',
  },
  {
    id: 'two-dogs',
    name: 'A woman with two dogs',
    says: 'Would {thing} survive a dog?',
    does: 'The ticket says {price}. One of the dogs has started reading it.',
    yes: 'That’s for me, that is. They’ve had a sausage each.',
    no: 'Best not. They’d only fight over it, and then over me.',
    whose: '{who} has one? And it’s still in one piece? Go on, then.',
  },
  {
    id: 'jar',
    name: 'A boy with a jar of coins',
    says: 'Is {thing} a good present for a mum?',
    does: 'He’s tipping out the jar to count it. The ticket says {price}.',
    yes: 'Can you not put it in a bag? I want to hold it.',
    no: 'I’ll come back when I’m nine.',
    whose: '{who} has one? Mum likes {who}. That’s the one, then.',
  },
  {
    id: 'engineer',
    name: 'A retired engineer',
    says: 'Who made {thing}? There’s a proper edge on that.',
    does: 'She has put on her other glasses. The ticket says {price}.',
    yes: 'That’s fair. I’d have charged more, and been slower.',
    no: 'I’d only take it apart. Then I’d be up all night.',
    whose: 'And {who} is still using it? That’s the only test there is. I’ll have it.',
  },
  {
    id: 'day-out',
    name: 'A couple on a day out',
    says: 'We said no more things. Is that {thing}?',
    does: 'They’re looking at each other, then at the {price}, then at each other.',
    yes: 'It isn’t a thing. It’s useful. That’s different. We’ve agreed.',
    no: 'We’re being good. We’ll talk about it the whole way home.',
    whose: 'It’s the same as {who}’s? Then it’s history. We never said no to history.',
  },
  {
    id: 'chips',
    name: 'A man eating chips',
    says: 'What do you do with {thing}, then?',
    does: 'He’s pointing at the {price} with a chip.',
    yes: 'Go on. Hold my chips. Don’t eat my chips.',
    no: 'I only had chip money, and I’ve had the chips.',
    whose: 'You made one for {who}? That’s nice, that. Have a chip. And yes.',
  },
  {
    id: 'lall',
    name: 'Mrs Lall',
    says: 'Good evening. I believe that is {thing}.',
    does: 'Her purse is out, with both hands on it. The ticket says {price}.',
    yes: 'Thank you. I shall use it on a weekday.',
    no: 'Not this evening, thank you. I did enjoy being asked.',
    whose: 'For {who}? I had no idea. One should call round more often. I will take it.',
  },
  {
    id: 'kit',
    name: 'Kit',
    says: 'I could’ve made {thing}. I didn’t. But I could’ve.',
    does: 'The ticket has a pink thumbprint on it now. It still says {price}.',
    yes: 'Sold. That was my leaving money. It’s fine. I’ve got ages.',
    no: 'Can’t. I’m saving up to leave. I’ve got nearly a bus.',
    whose: '{who}’s got one? {who} never said. Nobody tells me anything. I’ll take it.',
  },
  {
    id: 'olwen',
    name: 'Olwen',
    says: 'Now that is {thing} with a bit of showmanship in it.',
    does: 'The whole pier has just been told it’s {price}. Loudly.',
    yes: 'SOLD! To me! Give me a big hand! Thank you!',
    no: 'Not tonight. I’ve a wheel to feed. But what a finish on it!',
    whose: 'As used by {who}! Ladies and gentlemen! I’d put that on the sign. Yes!',
  },
  {
    id: 'noor',
    name: 'Noor',
    says: 'I require {thing}. I’ve brought a list, and it’s on the list.',
    does: 'The list is being compared with the ticket. The ticket says {price}.',
    yes: 'May I have a receipt? And one for the receipt file. Thank you.',
    no: 'It isn’t in the budget. I know, because I wrote the budget.',
    whose: 'Approved by {who}? Then I needn’t inspect it. I’ll inspect it for pleasure.',
  },
  {
    id: 'len',
    name: 'Len',
    says: 'That’s {thing}, that is.',
    does: 'He’s holding it up to the light. He hasn’t looked at the {price}.',
    yes: 'Right. Don’t wrap it. I’m only going home.',
    no: 'No. Mine nearly works. We’re used to each other.',
    whose: '{who}’s got one? Best have one in, then. For when {who} comes round.',
  },
]

const BY_THE: Record<string, string> = {
  'missing-f': 'a spare letter F',
  'cable-clips': 'a bag of cable clips',
  'plant-pots': 'a stack of plant pots',
  'dragon-eggs': 'a box of dragon eggs',
}

/** One of something, in the middle of a sentence: "a music box key", "a set of cup hooks". */
export function aThing({ id, name }: { id: string, name: string }): string {
  const lower = `${name[0]!.toLowerCase()}${name.slice(1)}`
  return BY_THE[id] ?? (/(?:s|feet)$/.test(lower) ? `a set of ${lower}` : `a ${lower}`)
}

/** The same, and what it is in when that is something special: "a box of dragon eggs in silk". */
export function aCopy(item: { id: string, name: string }, finish?: { name: string }): string {
  return finish ? `${aThing(item)} in ${finish.name.toLowerCase()}` : aThing(item)
}

/** What a line says once it knows. */
export function fill(words: string, { thing, price, who = '' }: { thing: string, price: string, who?: string }): string {
  return words.replaceAll('{thing}', thing).replaceAll('{price}', price).replaceAll('{who}', who)
}

/** Somebody at the stall: what they have picked up, and the roll that says who they are. */
interface Stopped {
  item: string
  roll: number
}

/** A visitor goes by a description, and has no pier in what they say. The rest live here, and stay here. */
const isVisitor = ({ name }: Customer) => name.startsWith('A ')

/** Everybody who might turn up where your stall is today: on the pier, or in a lane down the line with people of its own. */
function whoIsAbout(save: Save): Customer[] {
  const area = pitchToday(save)?.area ?? 'pier'
  return area === 'pier' ? customers : [...customers.filter(isVisitor), ...villageStories[area].customers ?? []]
}

/**
 * Who each of them is. Never the same person twice in an evening, never Ines before her train has come in, and nobody is
 * told that a thing was made for themselves.
 */
export function whoStops(village: Village, save: Save, talkers: readonly Stopped[]): Customer[] {
  const isHere = (customer: Customer) => customer.name !== 'Ines' || after('ticket-machine-gear')(village, save)
  const about = whoIsAbout(save)
  const chosen: Customer[] = []
  for (const { item, roll } of talkers) {
    const madeFor = village.parts.find(({ id }) => id === item)?.who
    const fit = about.filter(customer => isHere(customer) && !chosen.includes(customer) && customer.name !== madeFor)
    chosen.push(fit[roll % fit.length]!)
  }
  return chosen
}
