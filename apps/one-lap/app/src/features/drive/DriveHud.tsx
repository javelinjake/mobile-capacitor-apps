import type { StarTimes } from '@ld/one-lap-core'
import type { Hud } from './hud'
import type { Row } from '@/lib/race/standings'
import { gapWords, lapWords } from '@ld/one-lap-core'
import { LapRows } from '@/components/LapRows'
import { shortTable } from '@/lib/race/standings'
import { useReading } from './hud'
import { StarTimesRow } from './StarTimesRow'

function Clock({ hud }: { hud: Hud }) {
  const time = useReading(hud, ({ steps }) => lapWords(steps))
  return <p className="font-race text-[4.5rem] font-extrabold leading-[0.85] short:text-6xl" data-testid="clock">{time}</p>
}

/** Up or down on your best, or before there is one on whoever is out in front, at this point of the track. It says which in words, and not only in a colour. */
function Gap({ hud }: { hud: Hud }) {
  const words = useReading(hud, ({ gap }) => (gap === null ? null : `${gapWords(gap, 2)} ${gap > 0 ? 'down' : 'up'}`))
  if (words === null)
    return null
  return <p className={`rounded-lg px-3 py-0.5 text-2xl font-bold text-paper short:text-xl ${words.endsWith('up') ? 'bg-up' : 'bg-down'}`}>{words}</p>
}

/** Under the road: the clock, how you are doing, the times to beat and who there is to beat. */
export function DriveHud({ hud, rows, times, held }: { hud: Hud, rows: readonly Row[], times: StarTimes, held: number }) {
  return (
    <section className="shrink-0 border-t-[6px] border-you bg-paper px-4.5 pb-2.5 pt-3 text-tarmac short:pt-2" style={{ paddingBottom: 'calc(0.625rem + var(--safe-bottom))' }}>
      <div className="mb-2 flex min-h-16 items-end justify-between gap-3 short:mb-1 short:min-h-12">
        <Clock hud={hud} />
        <Gap hud={hud} />
      </div>
      <StarTimesRow hud={hud} times={times} held={held} />
      <div className="short:hidden"><LapRows rows={shortTable(rows)} isTight /></div>
    </section>
  )
}
