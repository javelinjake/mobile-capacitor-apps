import type { Spreading } from './use-spread'
import { hoursInShort } from '@/components/plate/names'

/** Which of the plates you are looking at, and how long each takes. There is one more for as long as there is something for it. */
export function PlateTabs({ spreading }: { spreading: Spreading }) {
  const { spread, plate, minutesFor, canHaveAnother, look, another } = spreading
  if (spread.plates === 1)
    return <button type="button" className="btn btn-outline min-h-12 px-1 text-base" onClick={another}>Another plate</button>
  return (
    <div className="flex gap-1" role="group" aria-label="Which plate">
      {Array.from({ length: spread.plates }, (_, number) => {
        const minutes = minutesFor(number)
        return (
          <button key={number} type="button" className="lf-plate-tab" aria-pressed={number === plate} aria-label={`Plate ${number + 1}, ${minutes ? hoursInShort(minutes) : 'with nothing on it'}`} onClick={() => look(number)}>
            <span>{number + 1}</span>
            <span className="text-sm">{minutes ? hoursInShort(minutes) : '–'}</span>
          </button>
        )
      })}
      {canHaveAnother ? <button type="button" className="lf-plate-tab" aria-label="Another plate" onClick={another}><span>+</span></button> : null}
    </div>
  )
}
