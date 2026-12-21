import type { CareerMilestone } from '@ld/pixel-pitch-core'
import { milestoneWords } from '@ld/pixel-pitch-core'
import { Link } from 'react-router'

/**
 * Career milestones reached: "Park · 50th goal", each leading to the footballer's career. On full time for the match
 * that reached them, and in the news once for a catch-up's.
 */
export function Milestones({ milestones, onOpen }: { milestones: readonly CareerMilestone[], onOpen?: () => void }) {
  if (milestones.length === 0)
    return null
  return (
    <div className="flex w-full flex-col gap-1" role="group" aria-label="Milestones">
      <h3 className="font-display text-xs text-warning">Milestones</h3>
      <ul className="flex flex-col gap-1">
        {milestones.map(milestone => (
          <li key={`${milestone.playerId}:${milestone.stat}:${milestone.count}`}>
            <Link to={`/squad?player=${encodeURIComponent(milestone.playerId)}`} onClick={onOpen} className="flex min-h-11 items-center gap-2 bg-raised px-3 shadow-[inset_0_0_0_2px_var(--color-warning)]">
              <span className="min-w-0 flex-1 truncate">{`${milestone.name.trim().split(/\s+/).at(-1)} · ${milestoneWords(milestone)}`}</span>
              <span className="text-muted" aria-hidden="true">›</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
