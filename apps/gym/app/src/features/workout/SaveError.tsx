import { useWorkout } from '@/app/workout-context'

export function SaveError() {
  const { error, stale, reload } = useWorkout()
  if (!error)
    return null
  return (
    <div className="mt-4 border border-error bg-base-100 p-3" role="alert">
      <p className="text-sm font-semibold text-error">{error}</p>
      {stale && <button className="btn btn-outline mt-3" type="button" onClick={() => void reload()}>Reload saved workout</button>}
    </div>
  )
}
