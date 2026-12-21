import type { ReportMoment, TimelineEntry } from '@ld/pixel-pitch-core'

const MARK: Record<TimelineEntry['kind'], string> = { goal: 'G', save: 'S', miss: 'M', halftime: 'HT', fulltime: 'FT' }
/** Percent of the line two markers need between them to sit side by side. */
const GAP = 9
const WORD: Record<TimelineEntry['kind'], string> = { goal: 'Goal', save: 'Save', miss: 'Miss', halftime: 'Half-time', fulltime: 'Full time' }

function tone(entry: TimelineEntry) {
  if (entry.kind === 'goal')
    return entry.side === 'for' ? 'bg-success text-success-content' : 'bg-error text-error-content'
  if (entry.kind === 'halftime' || entry.kind === 'fulltime')
    return 'bg-primary text-primary-content'
  return 'bg-slate text-base-content'
}

/**
 * The match as recorded, left to right: goals, saves and misses, ours above the line and theirs below, with the score
 * after each. A chance with a replay opens it. Only what the report holds: no possession, shots or momentum.
 */
export function MatchTimeline({ entries, minutes, playable, onOpen }: { entries: readonly TimelineEntry[], minutes: number, playable: readonly ReportMoment[], onOpen: (id: string) => void }) {
  const chances = entries.filter(entry => entry.kind !== 'halftime' && entry.kind !== 'fulltime')
  if (chances.length === 0)
    return null
  const canPlay = new Set(playable.map(moment => moment.id))
  const at = (entry: TimelineEntry) => Math.min(96, Math.max(4, entry.minute / minutes * 100))
  // Markers that would overlap go into a second lane, further from the line.
  const lanes = new Map<string, number>()
  const last: Record<string, number[]> = { for: [], against: [] }
  for (const entry of chances) {
    const side = entry.side === 'for' ? 'for' : 'against'
    const lane = last[side].findIndex(x => at(entry) - x >= GAP)
    const chosen = lane >= 0 ? lane : Math.min(last[side].length, 1)
    last[side][chosen] = at(entry)
    lanes.set(entry.id, chosen)
  }
  return (
    <div className="flex flex-col gap-1" aria-label="Match timeline">
      <h3 className="font-display text-xs text-muted">Timeline</h3>
      <ol className="relative h-30" aria-label="Chances in order">
        <li aria-hidden="true" className="absolute inset-x-0 top-1/2 h-0.5 bg-slate" />
        <li aria-hidden="true" className="absolute top-1/2 left-1/2 h-3 w-0.5 -translate-y-1/2 bg-primary" />
        {chances.map((entry) => {
          const lane = lanes.get(entry.id) ?? 0
          // Ours above the line, theirs below; lane 0 next to the line.
          const style = { left: `${at(entry)}%`, ...(entry.side === 'for' ? { bottom: `calc(50% + ${4 + lane * 30}px)` } : { top: `calc(50% + ${4 + lane * 30}px)` }) }
          const label = `${entry.minute}′ ${WORD[entry.kind]}${entry.side === 'for' ? ' for you' : ' against'}, ${entry.score[0]}–${entry.score[1]}${entry.played ? ', your moment' : ''}`
          const className = `absolute flex size-7 -translate-x-1/2 items-center justify-center text-xs font-bold ${tone(entry)} ${entry.played ? 'shadow-[0_0_0_2px_var(--color-accent)]' : ''}`
          return (
            <li key={entry.id} className="contents">
              {canPlay.has(entry.id)
                ? <button type="button" className={className} style={style} aria-label={`Watch ${label}`} onClick={() => onOpen(entry.id)}>{MARK[entry.kind]}</button>
                : <span className={className} style={style} aria-label={label}>{MARK[entry.kind]}</span>}
            </li>
          )
        })}
      </ol>
      <span className="flex justify-between text-xs text-muted" aria-hidden="true">
        <span>KO</span>
        <span>HT</span>
        <span>FT</span>
      </span>
    </div>
  )
}
