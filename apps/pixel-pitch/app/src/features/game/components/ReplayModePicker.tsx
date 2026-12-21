import type { ReplayMode } from '@/lib/replay-mode'
import { REPLAY_MODES } from '@/lib/replay-mode'

/**
 * The replay setting beside a match as it is told. Off is left to Settings, so the button cannot vanish mid-match by
 * a slip. When nothing may open by itself (reduced motion, a match kept to a clock) it says so.
 */
export function ReplayModePicker({ mode, onChange, automatic }: { mode: ReplayMode, onChange: (mode: ReplayMode) => void, automatic: boolean }) {
  return (
    <label className="flex min-h-12 items-center gap-2">
      <span>Replays</span>
      <select className="select min-h-12 select-sm" value={mode} onChange={event => onChange(event.target.value as ReplayMode)} aria-describedby={automatic ? undefined : 'replay-mode-note'}>
        {REPLAY_MODES.filter(entry => entry.mode !== 'off').map(entry => <option key={entry.mode} value={entry.mode}>{entry.label}</option>)}
      </select>
      {automatic ? null : <span id="replay-mode-note" className="text-sm text-muted">Tap to watch here</span>}
    </label>
  )
}
