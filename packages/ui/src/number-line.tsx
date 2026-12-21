import type { ReactNode } from 'react'

/**
 * Named marks on a line: everyone's answer, or everyone's tap on a timeline. The line runs down the left, smallest at
 * the top; each mark is a dot at its exact place with its label beside it, pushed apart so no two labels overlap and
 * joined to the dot by a short line. Guides (a target, the middle answer) run the full width.
 */

export interface NumberLineMark {
  key: string
  value: number
  label: ReactNode
  /** Written after the label, such as "7.8s". */
  detail?: string
  /** `accent` for the viewer's own, `ink` for one to pick out. */
  tone?: 'plain' | 'accent' | 'ink'
}

export interface NumberLineGuide {
  key: string
  value: number
  label: string
}

/**
 * Where each label goes: as near its ideal place (pixels from the top) as it can be, `gap` apart, within `height`.
 * The ideal places must be sorted. Labels that would run off the bottom are pushed back up.
 */
export function spreadRows(ideal: readonly number[], gap: number, height: number): number[] {
  const placed: number[] = []
  for (const [index, y] of ideal.entries())
    placed.push(Math.max(y, index === 0 ? 0 : placed[index - 1] + gap))
  for (let index = placed.length - 1; index >= 0; index--)
    placed[index] = Math.max(0, Math.min(placed[index], index === placed.length - 1 ? height - gap : placed[index + 1] - gap))
  return placed
}

const AXIS = 46
const LABELS = 66
const TONE = { plain: 'bg-base-100', accent: 'bg-primary text-primary-content', ink: 'bg-neutral text-neutral-content' }

export function NumberLine({ min, max, marks, guides = [], format = String, label, rowHeight = 32, className = '' }: {
  min: number
  max: number
  marks: NumberLineMark[]
  guides?: NumberLineGuide[]
  /** A value as it is written on the line's ends. */
  format?: (value: number) => string
  /** What the line shows, for a screen reader, such as "Everyone's answers". */
  label: string
  rowHeight?: number
  className?: string
}) {
  const rows = [
    ...marks.map(mark => ({ kind: 'mark' as const, key: mark.key, value: mark.value, mark })),
    ...guides.map(guide => ({ kind: 'guide' as const, key: guide.key, value: guide.value, guide })),
  ].sort((a, b) => a.value - b.value || (a.kind === 'guide' ? -1 : 1))
  const height = Math.max(rowHeight * 6, rowHeight * (rows.length + 1))
  const span = max > min ? max - min : 1
  const at = (value: number) => ((Math.min(max, Math.max(min, value)) - min) / span) * (height - rowHeight)
  const exact = rows.map(row => at(row.value))
  const placed = spreadRows(exact, rowHeight, height)
  const mid = rowHeight / 2

  return (
    <figure className={`relative m-0 ${className}`} style={{ height }} aria-label={label}>
      <svg className="absolute left-0 top-0 overflow-visible" width={LABELS} height={height} aria-hidden="true">
        <line x1={AXIS} x2={AXIS} y1={mid} y2={height - mid} stroke="var(--color-base-content)" strokeWidth="3" />
        {[0, height - rowHeight].map(y => <line key={y} x1={AXIS - 8} x2={AXIS + 8} y1={y + mid} y2={y + mid} stroke="var(--color-base-content)" strokeWidth="3" />)}
        {rows.map((row, index) => row.kind === 'mark'
          ? (
              <g key={row.key}>
                <path d={`M${AXIS} ${exact[index] + mid} L${LABELS - 6} ${placed[index] + mid} H${LABELS}`} fill="none" stroke="var(--color-base-content)" strokeWidth="2" />
                <circle cx={AXIS} cy={exact[index] + mid} r="5" fill={row.mark.tone === 'accent' ? 'var(--color-primary)' : 'var(--color-base-content)'} stroke="var(--color-base-content)" strokeWidth="2" />
              </g>
            )
          : <path key={row.key} d={`M${AXIS - 10} ${exact[index] + mid} L${LABELS - 6} ${placed[index] + mid} H${LABELS}`} fill="none" stroke="var(--color-base-content)" strokeWidth="3" strokeDasharray="4 3" />)}
      </svg>
      <span className="absolute left-0 w-[34px] text-right text-[11px] font-bold leading-none" style={{ top: mid - 5 }} aria-hidden="true">{format(min)}</span>
      <span className="absolute left-0 w-[34px] text-right text-[11px] font-bold leading-none" style={{ top: height - mid - 5 }} aria-hidden="true">{format(max)}</span>
      <ol className="m-0 list-none p-0">
        {rows.map((row, index) => (
          <li key={row.key} className="absolute right-0 flex items-center" style={{ top: placed[index] + 2, height: rowHeight - 4, left: LABELS }}>
            {row.kind === 'mark'
              ? (
                  <span className={`ld-box flex h-full min-w-0 max-w-full items-center gap-2 px-2 text-sm font-bold ${TONE[row.mark.tone ?? 'plain']}`}>
                    <span className="min-w-0 truncate">{row.mark.label}</span>
                    {row.mark.detail ? <span className="ld-tabular shrink-0 text-xs font-semibold">{row.mark.detail}</span> : null}
                  </span>
                )
              : <span className="flex h-full w-full items-center border-y-[3px] border-dashed border-base-content px-2 text-[13px] font-bold uppercase tracking-wide">{row.guide.label}</span>}
          </li>
        ))}
      </ol>
    </figure>
  )
}
