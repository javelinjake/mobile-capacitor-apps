import type { Row } from './layout'
import { memo, useEffect, useRef, useState } from 'react'
import { Person } from '@/components/Person'
import { lookOf } from '@/components/person-shapes'

/** More than this many shuffles at once and they're just there, instead of sliding the length of the picture. */
const MOST_AT_ONCE = 3

/**
 * One row of the queue. Everyone keeps their place in the drawing as they shuffle up: the whole row slides along by one,
 * somebody new is added at the back, and nobody else is drawn again.
 */
export const CrowdRow = memo(({ row, shuffles }: { row: Row, shuffles: number }) => {
  const step = row.shuffles ? shuffles : 0
  const before = useRef(step)
  const isSmall = step >= before.current && step - before.current <= MOST_AT_ONCE
  useEffect(() => {
    before.current = step
  }, [step])

  // Whoever is here when the row first appears was here already. Anyone after that walks in.
  const [hereAlready] = useState(row.people)
  const apart = row.direction * row.spacing / row.scale
  return (
    <g className="row-moves" style={{ transform: `translate(${row.frontX}px, ${row.y}px) scale(${row.scale})` }}>
      <g className={isSmall ? 'shuffles' : ''} style={{ transform: `translateX(${-step * apart}px)` }}>
        {Array.from({ length: Math.max(0, row.people) }, (_, slot) => {
          const who = step + slot
          return <Person key={who} look={lookOf(row.before + who)} x={who * apart} walksFrom={!row.shuffles && slot >= hereAlready ? row.direction : 0} />
        })}
      </g>
    </g>
  )
})
