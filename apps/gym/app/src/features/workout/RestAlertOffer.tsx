import { isAndroid } from '@ld/native'
import { useState } from 'react'
import { useWorkout } from '@/app/workout-context'
import { askForAlerts, canAlert, phoneAlerts } from '@/lib/alerts'

/** Asked once, in the first rest, when it is plain what the alert is for. Either answer puts it away for good. */
export function RestAlertOffer() {
  const { library, latest, commit, saving, stale } = useWorkout()
  const [blocked, setBlocked] = useState(false)
  if (!canAlert() || (library.settings.restNotify !== null && !blocked))
    return null

  async function answer(yes: boolean) {
    const allowed = yes && await askForAlerts()
    if (yes && !allowed)
      setBlocked(true)
    if (await commit({ kind: 'settings', settings: { ...latest().library.settings, restNotify: yes } }, latest().library.revision) && allowed)
      phoneAlerts.update(latest().library, true, true)
  }

  return (
    <div className="border-t border-dashed border-base-300 p-4">
      {blocked
        ? <p role="status" className="text-sm">Your phone is blocking alerts from Gym. Allow notifications for it in the phone’s settings and they will start.</p>
        : (
            <>
              <p className="text-sm">{`Locking the phone between sets? Gym can alert you when rest ends.${isAndroid() ? ' Android may be a few minutes late with it. To be exact, keep the screen on from Settings.' : ''}`}</p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <button type="button" className="btn btn-outline" disabled={saving || stale} onClick={() => void answer(false)}>No thanks</button>
                <button type="button" className="btn btn-neutral" disabled={saving || stale} onClick={() => void answer(true)}>Alert me</button>
              </div>
            </>
          )}
    </div>
  )
}
