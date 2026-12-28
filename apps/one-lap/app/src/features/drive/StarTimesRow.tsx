import type { StarTimes } from '@ld/one-lap-core'
import type { Hud } from './hud'
import { starTimeWords } from '@ld/one-lap-core'
import { StarIcon } from '@/components/Stars'
import { starsWords, startWithCapital } from '@/lib/words'
import { useReading } from './hud'

/** The three times to beat. Each is crossed out as the clock goes past it. */
export function StarTimesRow({ hud, times, held }: { hud: Hud, times: StarTimes, held: number }) {
  const left = useReading(hud, ({ steps }) => times.filter(time => steps <= time).length)
  return (
    <ul className="mb-2 flex items-center justify-between short:mb-1">
      {times.map((time, i) => (
        <li key={time} className="flex items-center gap-1.5">
          <span className="sr-only">{`${startWithCapital(starsWords(i + 1))}${held > i ? ', won' : ''}`}</span>
          <span className="flex" aria-hidden="true">{Array.from({ length: i + 1 }, (_, n) => <StarIcon key={n} isHeld={held > i} className="size-4.5" />)}</span>
          <span className={`text-lg font-bold leading-tight ${i < left ? '' : 'line-through decoration-2'}`}>{starTimeWords(time)}</span>
        </li>
      ))}
    </ul>
  )
}
