import { useWorkout } from '@/app/workout-context'

/**
 * A failed save, and the way back from a change made in another window. On a screen with a docked footer it goes in
 * the footer (`compact`), beside the action, so it is never below the fold where nobody sees it.
 */
export function SaveError({ compact = false }: { compact?: boolean }) {
  const { error, stale, reload } = useWorkout()
  if (!error)
    return null
  return (
    <div className={`${compact ? 'mb-2 flex items-center justify-between gap-2' : 'mt-4'} border border-error bg-base-100 p-3`} role="alert">
      <p className="text-sm font-semibold text-error">{error}</p>
      {stale && <button className={`btn btn-outline ${compact ? 'btn-sm shrink-0' : 'mt-3'}`} type="button" onClick={() => void reload()}>Reload saved workout</button>}
    </div>
  )
}
