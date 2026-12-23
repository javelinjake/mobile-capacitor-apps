import type { AlertPermission } from '@/lib/alerts'
import type { TrainingSettings } from '@/lib/workout/library'
import { SettingsGroup, SwitchRow } from '@ld/mobile-ui'
import { isAndroid } from '@ld/native'
import { useAppState } from '@ld/native/react'
import { useEffect, useState } from 'react'
import { useWorkout } from '@/app/workout-context'
import { WeekdayPicker } from '@/components/WeekdayPicker'
import { ReminderTime } from '@/features/settings/ReminderTime'
import { alertPermission, askForAlerts, phoneAlerts } from '@/lib/alerts'

/** Days to start from: the plan's own, or three spread through the week. */
const SPREAD = [1, 3, 5]

/** Alerts for when Gym is not on screen. The phone is only asked when a switch is turned on. */
export function AlertSettings() {
  const { library, latest, commit, saving, stale } = useWorkout()
  const { settings } = library
  const { reminders } = settings
  const { onResume } = useAppState()
  const [permission, setPermission] = useState<AlertPermission | null>(null)
  const wanted = settings.restNotify === true || reminders.on

  useEffect(() => {
    const read = () => void alertPermission().then(setPermission)
    read()
    return onResume(read)
  }, [onResume])

  const save = (patch: Partial<TrainingSettings>) => commit({ kind: 'settings', settings: { ...latest().library.settings, ...patch } }, latest().library.revision)

  async function ask() {
    const allowed = await askForAlerts()
    setPermission(allowed ? 'granted' : 'denied')
    return allowed
  }

  /** The switches can come on with a restored backup, on a phone that has never been asked. */
  async function allow() {
    if (await ask())
      phoneAlerts.update(latest().library, true, true)
  }

  async function turnOn(patch: Partial<TrainingSettings>) {
    const allowed = await ask()
    // Kept on even when blocked, so allowing it in the phone's settings is all that is left to do.
    if (await save(patch) && allowed)
      phoneAlerts.update(latest().library, true, true)
  }

  return (
    <div className="drawing-frame mt-6 border border-base-300 bg-base-100 p-4">
      <SettingsGroup label="When Gym is not on screen">
        <SwitchRow
          label="Rest and timer alerts"
          description="When rest ends or a timed set reaches its target."
          checked={settings.restNotify === true}
          onChange={on => void (on ? turnOn({ restNotify: true }) : save({ restNotify: false }))}
        />
        <SwitchRow
          label="Training reminders"
          description="On the days you pick, unless you have already trained."
          checked={reminders.on}
          onChange={(on) => {
            const plan = library.programmes.find(p => p.id === library.activeProgrammeId)?.weekdays ?? []
            const weekdays = reminders.weekdays.length ? reminders.weekdays : plan.length ? plan : SPREAD
            void (on ? turnOn({ reminders: { ...reminders, on, weekdays } }) : save({ reminders: { ...reminders, on } }))
          }}
        />
      </SettingsGroup>
      {wanted && permission === 'denied' && <p role="status" className="mt-3 border border-warning p-3 text-sm">Your phone is blocking alerts from Gym. Nothing will arrive until you allow notifications for it in the phone’s settings.</p>}
      {wanted && permission === 'prompt' && (
        <div className="mt-3 border border-warning p-3">
          <p role="status" className="text-sm">This phone has not been asked to allow alerts from Gym yet. Nothing will arrive until it has.</p>
          <button type="button" className="btn btn-neutral mt-3 w-full" onClick={() => void allow()}>Allow alerts</button>
        </div>
      )}
      {reminders.on && (
        <div className="mt-4 grid gap-3">
          <WeekdayPicker label="Remind me on" value={reminders.weekdays} onChange={weekdays => void save({ reminders: { ...reminders, weekdays } })} />
          {!reminders.weekdays.length && <p className="text-sm">Pick at least one day.</p>}
          <ReminderTime saved={reminders.time} busy={saving || stale} onSave={time => void save({ reminders: { ...reminders, time } })} />
        </div>
      )}
      <p className="mt-4 text-sm">
        {isAndroid()
          ? 'Android can deliver an alert several minutes late to save battery. For rest you can rely on to the second, keep the screen on.'
          : 'Focus and silent mode can mute or hide an alert.'}
      </p>
    </div>
  )
}
