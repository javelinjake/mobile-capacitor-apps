import type { Library } from '@/lib/workout/library'
import { AppBar, ScreenContent, SettingsGroup, SwitchRow } from '@ld/mobile-ui'
import { exportFile } from '@ld/native'
import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useWorkout } from '@/app/workout-context'
import { SaveError } from '@/features/workout/SaveError'
import { haptics } from '@/lib/feedback/haptics'
import { backupFromText } from '@/lib/workout/library'

export function SettingsPage() {
  const navigate = useNavigate()
  const [vibration, setVibration] = haptics.useSetting()
  const { library, commit, saving, stale } = useWorkout()
  const [settings, setSettings] = useState(library.settings)
  const [backup, setBackup] = useState<Library | null>(null)
  const [message, setMessage] = useState('')
  const [confirm, setConfirm] = useState(false)
  const busy = saving || stale
  return (
    <>
      <AppBar title="Settings" onHome={() => navigate('/', { replace: true })} />
      <ScreenContent>
        <div className="drawing-frame border border-base-300 bg-base-100 p-4">
          <SettingsGroup label="On this device">
            <SwitchRow label="Vibration" description="A light tap when you press a button." checked={vibration} onChange={setVibration} />
            <SwitchRow label="Rest finished vibration" description="When the timer reaches zero while Gym is open." checked={settings.restFeedback} onChange={value => setSettings(s => ({ ...s, restFeedback: value }))} />
            <SwitchRow label="Show the bar" checked={settings.showBar} onChange={value => setSettings(s => ({ ...s, showBar: value }))} />
          </SettingsGroup>
          <div className="grid gap-3 mt-4">
            <label>
              Default rest (seconds)
              <input type="number" min={0} max={3600} className="input w-full" value={settings.restSeconds} onChange={e => setSettings(s => ({ ...s, restSeconds: Number(e.target.value) }))} />
            </label>
            <label>
              Bar weight (kg)
              <select className="select w-full" value={settings.bar} onChange={e => setSettings(s => ({ ...s, bar: Number(e.target.value) }))}>
                {[...new Set([5000, 10000, 15000, 20000, 25000, settings.bar])].sort((a, b) => a - b).map(g => (
                  <option key={g} value={g}>
                    {g / 1000}
                    {' '}
                    kg
                  </option>
                ))}
              </select>
            </label>
            <h2 className="measure">Available plate pairs</h2>
            {settings.plates.map((p, index) => (
              <label key={p.grams} className="flex items-center justify-between">
                {p.grams / 1000}
                {' '}
                kg per plate
                <input aria-label={`${p.grams / 1000} kg pairs`} className="input w-24" type="number" min={0} max={10} value={p.pairs} onChange={e => setSettings(s => ({ ...s, plates: s.plates.map((p, i) => i === index ? { ...p, pairs: Number(e.target.value) } : p) }))} />
              </label>
            ))}
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || !Number.isInteger(settings.restSeconds) || settings.restSeconds < 0 || settings.restSeconds > 3600 || settings.plates.some(p => !Number.isInteger(p.pairs) || p.pairs < 0 || p.pairs > 10)}
              onClick={async () => {
                if (await commit({ kind: 'settings', settings }, library.revision))
                  setMessage('Settings saved.')
              }}
            >
              Save training settings
            </button>
          </div>
        </div>
        <section className="drawing-frame border border-base-300 bg-base-100 mt-6 p-4">
          <h2 className="text-xl font-bold">Backup & restore</h2>
          <p className="mt-2">Your records live on this device. Clearing app data or uninstalling may remove them. Keep a backup somewhere safe.</p>
          <button
            type="button"
            className="btn btn-outline w-full mt-4"
            onClick={async () => {
              const result = await exportFile({ filename: 'gym-backup.json', data: JSON.stringify(library, null, 2), mimeType: 'application/json' })
              setMessage(result === 'unavailable' ? 'Could not export backup.' : result === 'shared' ? 'Backup handed to your device.' : 'Export cancelled.')
            }}
          >
            Export backup
          </button>
          <label className="block mt-4">
            Import Gym backup
            <input
              type="file"
              accept=".json,application/json"
              className="file-input w-full mt-2"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                setBackup(null)
                if (!file)
                  return
                try {
                  if (file.size > 20_000_000)
                    throw new Error('Backup too large.')
                  const data = backupFromText(await file.text())
                  setBackup(data)
                  setMessage('')
                }
                catch { setMessage('Could not read this Gym backup. Nothing changed.') }
              }}
            />
          </label>
          {backup && (
            <div className="mt-3">
              <p>
                {backup.history.length}
                {' '}
                finished workouts ·
                {' '}
                {backup.saved.length}
                {' '}
                saved workouts ·
                {' '}
                {backup.active ? '1 active workout' : 'no active workout'}
              </p>
              <p className="text-error">Restoring replaces all current training data.</p>
              <button type="button" className="btn btn-outline mt-3 w-full" disabled={busy} onClick={() => setConfirm(true)}>Restore backup</button>
            </div>
          )}
          {message && <p role="status" className="mt-3">{message}</p>}
        </section>
        <SaveError />
      </ScreenContent>
      <ConfirmDialog
        open={confirm}
        title="Replace all training data?"
        body="Export your existing data first. Restoring replaces the active workout, history, saved workouts, exercises and training settings."
        confirmLabel="Replace data"
        onCancel={() => setConfirm(false)}
        onConfirm={async () => {
          if (backup && await commit({ kind: 'restore', library: backup }, library.revision)) {
            setSettings(backup.settings)
            setBackup(null)
            setMessage('Backup restored.')
          }
          setConfirm(false)
        }}
      />
    </>
  )
}
