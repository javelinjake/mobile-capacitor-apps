import type { Upgrade } from '../content/upgrades'
import type { Queue } from '../rules/queue'
import { placeAt } from '../content/places'
import { RUMOURS } from '../content/rumours'
import { canAfford, onSale } from '../rules/buy'
import { writePeople } from './numbers'
import { writeDuration } from './time'

/** An upgrade's name inside a sentence: "the souvenir tea towel", "a ferry lane". */
export function nameInSentence(upgrade: Upgrade): string {
  const name = upgrade.name.charAt(0).toLowerCase() + upgrade.name.slice(1)
  return /^(?:a|somebody’s|one) /.test(name) ? name : `the ${name}`
}

function list(things: string[]): string {
  return things.length < 2 ? things.join('') : `${things.slice(0, -1).join(', ')} and ${things.at(-1)}`
}

/** What a screen reader says when it's asked how things are. */
export function writeSummary(q: Queue): string {
  const affordable = onSale(q).filter(upgrade => canAfford(q, upgrade)).map(nameInSentence)
  return `${writePeople(q.people)} waiting. ${affordable.length > 0 ? `You can afford ${list(affordable)}.` : 'You can’t afford anything yet.'}`
}

/** The reminder. */
export function writeReminder(upgrade: Upgrade): string {
  return `You can afford ${nameInSentence(upgrade)}. No rush.`
}

/** "It's free. Before that, cheese." */
export function writeClaims(rumours: Queue['rumours']): string {
  const [last, before] = [rumours.at(-1), rumours.at(-2)]
  if (!last)
    return 'Nobody’s asked what for.'
  return `${RUMOURS[last].claim}.${before ? ` Before that, ${RUMOURS[before].short}.` : ''}`
}

/** The ticket's "A bus, cheese, free, closing". Empty if they never spread one. */
export function writeThoughts(rumours: Queue['rumours']): string {
  const all = rumours.map(rumour => RUMOURS[rumour].short).join(', ')
  return all.charAt(0).toUpperCase() + all.slice(1)
}

/** Under a place's name on Where it goes. */
export function writePlaceLine(q: Queue, place: number): string {
  const { peopleInWords } = placeAt(place)
  if (place === q.place)
    return `${peopleInWords}, you’re here`
  const at = q.reached[place]
  return at === undefined ? peopleInWords : `${peopleInWords}, ${writeDuration(at)} in`
}
