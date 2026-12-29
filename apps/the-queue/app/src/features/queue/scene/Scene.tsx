import { FREE_UNTIL_PLACE, writeSummary } from '@ld/the-queue-core'
import { useMemo } from 'react'
import { TeaSeller } from '@/components/Person'
import { useGame, useQueue, useSettings } from '@/lib/game/game'
import { CrowdRow } from './CrowdRow'
import { layoutFor, rowsAt, SCENE, YOU } from './layout'
import { Scenery } from './Scenery'
import { Speech } from './Speech'
import { YourTags } from './YourTags'

/** Where the queue has got to, and everybody in it. */
export function Scene() {
  const place = useQueue(queue => queue.place)
  // Outside the door everybody's drawn. After that only how many rows there are matters.
  const people = useQueue(queue => queue.place === 0 ? Math.floor(queue.people) : 0)
  const rows = useQueue(rowsAt)
  const { biggerPeople: bigger } = useSettings()
  // They got to the coast by themselves, and stopped at the edge.
  const isByTheSea = useGame(({ save }) => save.away?.onDoorstep === true && save.queue.place + 1 === FREE_UNTIL_PLACE)
  const layout = useMemo(() => isByTheSea
    ? layoutFor({ place: FREE_UNTIL_PLACE, people, rows: 2, bigger })
    : layoutFor({ place, people, rows, bigger }), [place, people, rows, bigger, isByTheSea])
  const shuffles = useGame(view => view.now.shuffles)
  const you = bigger ? YOU.bigger : YOU.usual
  const summary = useQueue(writeSummary)
  // Nobody talks over While you were away.
  const line = useGame(view => view.save.away ? null : view.line)

  return (
    <div className="absolute inset-x-0 bottom-0" style={{ aspectRatio: SCENE.width / SCENE.height }}>
      {/* A screen reader hears how things are when it's asked, and never every person. */}
      <svg viewBox={`0 0 ${SCENE.width} ${SCENE.height}`} className="block h-full w-full overflow-visible" role="img" aria-label={summary}>
        <g key={isByTheSea ? 'sea' : place} className="arrive">
          <Scenery place={place} layout={layout} isByTheSea={isByTheSea} />
          <path d={layout.ground} className="fill-none stroke-ink" strokeWidth="6" />
          {layout.rows.map(row => <CrowdRow key={row.number} row={row} shuffles={shuffles} />)}
        </g>
        <TeaSeller {...you} />
      </svg>
      <YourTags you={you} />
      {line === null ? null : <Speech key={line} line={line} layout={layout} />}
    </div>
  )
}
