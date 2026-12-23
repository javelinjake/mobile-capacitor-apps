import type { ReactNode } from 'react'
import type { ExerciseRef } from '@/lib/workout/measures'
import type { SetTimer } from '@/lib/workout/model'
import { useServerNow } from '@ld/react-utils'
import { useDeadlineBuzz } from '@/features/workout/use-deadline-buzz'
import { timeText } from '@/lib/workout/set-values'
import { leadIn, readTimer } from '@/lib/workout/timer'

function clockText(total: number) {
  const seconds = String(total % 60).padStart(2, '0')
  const minutes = Math.floor(total / 60)
  return minutes < 60 ? `${minutes}:${seconds}` : `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}:${seconds}`
}

/** The same height and one line of words whether it runs or not, so the fields under it never move. */
function ClockFace({ value, label, share, action }: { value: string, label: string, share: number, action?: ReactNode }) {
  return (
    <div className="border-b border-dashed border-base-300 p-4">
      <div className="flex min-h-16 items-end justify-between gap-3">
        <span role="timer" aria-label="Set timer" className="text-6xl font-extrabold tracking-tighter tabular-nums">{value}</span>
        {action}
      </div>
      <div className="mt-3 h-4 border bg-base-200" aria-hidden="true"><div className="h-full bg-neutral" style={{ width: `${Math.round(share * 100)}%` }} /></div>
      <div className="ruler" />
      <p className="measure mt-2" role="status">{label}</p>
    </div>
  )
}

function RunningClock({ timer, exercise }: { timer: SetTimer, exercise: Pick<ExerciseRef, 'equipment'> }) {
  // Four looks a second, so the number changes on the second rather than up to one late. The clock itself is the stored
  // start; a tick from just before it was stored must not show more than the lead-in.
  const now = Math.max(useServerNow(undefined, 250), timer.startedAt - leadIn(exercise) * 1000)
  const { startsIn, elapsed, reachedTarget } = readTimer(timer, now)
  useDeadlineBuzz(reachedTarget, timer.alerted, 'timer-alert')
  const target = timer.targetSeconds
  const label = startsIn ? 'Get ready' : reachedTarget ? `Target of ${timeText(target!)} reached` : target ? `Target ${timeText(target)}` : 'Running'
  return <ClockFace value={startsIn ? String(startsIn) : clockText(elapsed)} label={label} share={startsIn ? 0 : target ? Math.min(1, elapsed / target) : 1} />
}

/** Times the open set. The clock reads a stored start, so locking the phone or closing the app does not stop it. */
export function SetClock({ timer, exercise, disabled, onStart }: {
  timer: SetTimer | null
  exercise: Pick<ExerciseRef, 'equipment'>
  disabled: boolean
  onStart: () => void
}) {
  if (timer && timer.stoppedAt === null)
    return <RunningClock timer={timer} exercise={exercise} />
  const elapsed = timer ? readTimer(timer, timer.stoppedAt!).elapsed : 0
  const lead = leadIn(exercise)
  return (
    <ClockFace
      value={clockText(elapsed)}
      label={timer ? 'Timed. Correct it below.' : lead ? `${lead} seconds to get into position` : 'Starts at once'}
      share={timer?.targetSeconds ? Math.min(1, elapsed / timer.targetSeconds) : 0}
      action={<button type="button" className="btn btn-neutral min-h-12" disabled={disabled} onClick={onStart}>{timer ? 'Time again' : 'Start timer'}</button>}
    />
  )
}
