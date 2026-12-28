import type { LapResponse, TimedLap } from '@ld/one-lap-core'
import type { Payload } from 'payload'
import { gapWords, raceDay, rankLaps } from '@ld/one-lap-core'
import { tell } from './tell'

/**
 * Somebody's new lap is the quickest: tells whoever it took first place from, in each group they share. `before` is
 * their own best until now. If that was already ahead, nobody has lost anything.
 */
export async function tellWhoLostFirst(payload: Payload, { me, crews, laps }: Pick<LapResponse, 'me' | 'crews' | 'laps'>, before: TimedLap | null, now: number) {
  const day = raceDay(now)
  const told = new Set<string>()
  for (const crew of crews) {
    const members = new Set(crew.members.map(member => member.userId))
    const [first, second] = rankLaps(laps.filter(lap => lap.pace === 'normal' && !lap.isAfter && members.has(lap.userId)))
    if (!first || !second || first.userId !== me.id || told.has(second.userId))
      continue
    if (before && rankLaps([before, second])[0] === before)
      continue
    told.add(second.userId)
    await tell(payload, {
      userId: second.userId,
      type: 'lost-first',
      key: `lost-first:${day}:${me.id}:${first.steps}`,
      body: `${me.name}’s just gone ${gapWords(second.steps - first.steps, 2)} quicker than you.`,
      path: '/table',
    }, now)
  }
}
