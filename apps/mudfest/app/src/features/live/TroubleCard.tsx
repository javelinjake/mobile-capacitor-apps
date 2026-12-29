import type { FestivalView } from '@/lib/game/festival'
import { TROUBLES } from '@ld/mudfest-core'
import { useEffect } from 'react'
import { Panel, Title } from '@/components/poster'
import { playSound } from '@/lib/audio'
import { haptics } from '@/lib/feedback'
import { festival } from '@/lib/game/game'
import { cash, troubleWords } from '@/lib/words'

/** Time stops. Two ways out, with what each costs on the button, and no way to see what happens next. */
export function TroubleCard({ view }: { view: FestivalView }) {
  const w = view.weekend
  const asking = w?.asking ?? -1
  useEffect(() => {
    playSound('trouble')
    haptics.buzz('warning')
  }, [asking])
  if (!w || asking < 0)
    return null
  const { what, ways } = troubleWords(asking)
  return (
    <Panel className="ld-rise">
      <div role="alert">
        <Title className="text-2xl leading-tight">{what(w)}</Title>
      </div>
      <div className="flex flex-col gap-2">
        {TROUBLES[asking]!.ways.map(({ cost }, way) => (
          <button
            key={ways[way]!.do}
            type="button"
            className="btn btn-neutral h-auto min-h-14 justify-between px-4 py-2 text-left text-lg"
            data-testid={`way-${way}`}
            onClick={() => {
              festival.answer(way as 0 | 1)
              playSound('sent')
            }}
          >
            <span>{ways[way]!.do}</span>
            <span className={`shrink-0 font-bold ${cost > 0 ? 'text-secondary' : cost < 0 ? 'text-success' : 'text-base-content/70'}`}>{cost > 0 ? cash(-cost) : cost < 0 ? `+${cash(-cost)}` : 'Free'}</span>
          </button>
        ))}
      </div>
    </Panel>
  )
}
