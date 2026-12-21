import type { MatchEvent } from './match'

/**
 * A stable id for each event of a match, whatever its minute and wherever it sits in the list: the side, minute and
 * slot, the kind it was played as, and a count for repeats of all four. A conceded goal turned into a save by a played
 * chance keeps its id (it was a goal when played), and a goal a played chance adds gets one of its own (`:chance`),
 * so the other events keep theirs when the result changes. Read from the events alone: nothing is stored.
 */
export function eventIds(events: readonly MatchEvent[]): Map<MatchEvent, string> {
  const seen = new Map<string, number>()
  const ids = new Map<MatchEvent, string>()
  for (const event of events) {
    const played = event.chance === 'save' ? 'goal' : event.kind
    const added = event.chance && event.chance !== 'save' ? ':chance' : ''
    const key = `${event.side}:${event.minute}:${event.slot}:${played}${added}`
    const count = seen.get(key) ?? 0
    seen.set(key, count + 1)
    ids.set(event, count === 0 ? key : `${key}#${count}`)
  }
  return ids
}
