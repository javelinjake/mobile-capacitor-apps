import type { CSSProperties, ReactNode } from 'react'
import { delayStyle } from '@ld/ui'

/** A ranked table (league table, leaderboard) as an ordered list. `label` names it for assistive tech. */
export function RankList({ label, children, className = '' }: { label: string, children: ReactNode, className?: string }) {
  return <ol aria-label={label} className={`flex flex-col gap-1 overflow-hidden ${className}`}>{children}</ol>
}

export type RankEmphasis = 'leader' | 'self' | 'pending' | 'none'

const EMPHASIS: Record<RankEmphasis, string> = {
  // The leader's row is a slanted bar in the neutral colour, like a caption.
  leader: 'ld-slant-edge bg-neutral text-neutral-content pr-[calc(var(--ld-slant,1.25rem)*0.8+1rem)]',
  // The person's own row: a primary marker down the left edge.
  self: 'bg-base-200 text-base-content shadow-[inset_4px_0_0_var(--color-primary)] pr-4',
  // Not played yet: an outline with a dashed edge.
  pending: 'border-2 border-l-0 border-dashed border-base-300 text-base-content pr-4',
  none: 'bg-base-200 text-base-content pr-4',
}

/**
 * One row of a RankList: rank, name with a line under it, a value at the right, and an optional action (NUDGE).
 * `rank` null shows a dash (not ranked yet). Slides in after `delay` ms.
 *
 * `onSelect` makes the row (all but the action) a button, named by `selectLabel`. `compact` is a shorter row in
 * smaller type, for a long table (a league of twenty) that should fit a screen.
 */
export function RankRow({
  rank,
  title,
  subtitle,
  value,
  emphasis = 'none',
  action,
  delay,
  onSelect,
  selectLabel,
  compact = false,
}: {
  rank?: number | null
  title: ReactNode
  subtitle?: ReactNode
  value?: ReactNode
  emphasis?: RankEmphasis
  action?: ReactNode
  delay?: number
  onSelect?: () => void
  selectLabel?: string
  compact?: boolean
}) {
  const muted = emphasis === 'leader' ? 'opacity-75' : 'text-base-content/70'
  const big = compact ? 'text-2xl' : 'text-3xl'
  const body = (
    <>
      <span className={`ld-display ld-tabular w-7 shrink-0 ${big} ${rank == null ? muted : ''}`}>
        {rank == null ? '–' : rank}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={`ld-display truncate ${compact ? 'text-xl' : 'text-2xl'}`}>{title}</span>
        {subtitle ? <span className={`ld-label truncate ${compact ? 'text-xs' : 'text-sm'} ${muted}`}>{subtitle}</span> : null}
      </span>
      {value !== undefined && value !== null ? <span className={`ld-display ld-tabular shrink-0 ${big}`}>{value}</span> : null}
    </>
  )
  return (
    <li
      className={`ld-slide flex ${compact ? 'min-h-12' : 'min-h-16'} items-center gap-3 pl-5 ${EMPHASIS[emphasis]}`}
      style={delayStyle(delay, { '--ld-banner-slant': 'calc(var(--ld-slant, 1.25rem) * 0.8)' } as CSSProperties)}
      data-emphasis={emphasis}
    >
      {onSelect
        ? <button type="button" data-press aria-label={selectLabel} className="flex min-h-11 min-w-0 flex-1 items-center gap-3 self-stretch text-left" onClick={onSelect}>{body}</button>
        : body}
      {action ? <span className="shrink-0">{action}</span> : null}
    </li>
  )
}
