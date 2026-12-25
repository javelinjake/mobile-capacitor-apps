import type { Look } from '@/components/person-shapes'
import { Person } from '@/components/Person'

const LOOKS: Look[] = ['plain', 'plain', 'plain', 'dog', 'plain', 'hat', 'plain', 'tea', 'plain']
const WAITING = LOOKS.map((look, index) => ({ look, x: 24 + index * 43 }))

/** Nine of them, waiting. */
export function PeopleOnTheWay() {
  return (
    <svg viewBox="0 0 390 300" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full" role="img" aria-label="People waiting">
      {WAITING.map(({ look, x }) => <Person key={x} look={look} x={x} y={247} scale={1.75} />)}
      <path d="M-200 250H590" className="stroke-ink" strokeWidth="7" />
    </svg>
  )
}
