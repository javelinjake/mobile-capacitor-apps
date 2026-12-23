import { isAndroid } from '@ld/native'
import { useEffect, useState } from 'react'
import { useWorkout } from '@/app/workout-context'
import { alertPermission, askForAlerts, canAlert, phoneAlerts } from '@/lib/alerts'

/**
 * Asked once, in the first rest, when it is plain what the alert is for. Either answer puts it away for good, unless
 * alerts came on with a restored backup and this phone has never been asked.
 */
export function RestAlertOffer() {
  const { library, latest, commit, saving, stale } = useWorkout()
  const [blocked, setBlocked] = useState(false)
  const [unasked, setUnasked] = useState(false)
  const { restNotify } = library.settings

  useEffect(() => {
    if (canAlert() && restNotify)
      void alertPermission().then(permission => setUnasked(permission === 'prompt'))
  }, [restNotify])

  if (!canAlert() || (restNotify !== null && !(restNotify && unasked) && !blocked))
    return null

  async function answer(yes: boolean) {
    const allowed = yes && await askForAlerts()
    setUnasked(false)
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
