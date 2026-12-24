import type { Day } from '@ld/half-time-core'
import { nextSurge, timeAt } from '@ld/half-time-core'
import { PlayCard } from './PlayCard'

/** The only words before the first go at a day: what to do, the one thing this day teaches, and when it gets busy. */
export function StartCard({ day, onStart, onLeave }: { day: Day, onStart: () => void, onLeave: () => void }) {
  const first = nextSurge(day, 0)
  return (
    <PlayCard title="Hold the grid at 50" onClose={onLeave}>
      <p className="text-lg leading-snug">Keep the needle in the green.</p>
      <p className="text-lg leading-snug">{day.words.lesson}</p>
      {first ? <p className="text-lg font-bold leading-snug">{`${first.kettles} at ${timeAt(day.clock, first.at)}`}</p> : null}
      <button type="button" className="btn btn-secondary btn-main mt-2.5 w-full" data-autofocus onClick={onStart}>Kick off</button>
    </PlayCard>
  )
}
