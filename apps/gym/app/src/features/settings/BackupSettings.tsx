import type { Library } from '@/lib/workout/library'
import { exportFile } from '@ld/native'
import { ConfirmDialog } from '@ld/ui'
import { useState } from 'react'
import { useWorkout } from '@/app/workout-context'
import { backupFromText } from '@/lib/workout/library'

const MAX_BACKUP = 20_000_000

export function BackupSettings() {
  const { library, commit, saving, stale } = useWorkout()
  const [backup, setBackup] = useState<Library | null>(null)
  const [message, setMessage] = useState('')
  const [confirm, setConfirm] = useState(false)

  async function exportBackup() {
    const result = await exportFile({ filename: 'gym-backup.json', data: JSON.stringify(library, null, 2), mimeType: 'application/json' })
    setMessage(result === 'unavailable' ? 'Could not export backup.' : result === 'shared' ? 'Backup handed to your device.' : 'Export cancelled.')
  }

  async function chooseFile(file: File | undefined) {
    setBackup(null)
    if (!file)
      return
    try {
      if (file.size > MAX_BACKUP)
        throw new Error('Backup too large.')
      setBackup(backupFromText(await file.text()))
      setMessage('')
    }
    catch {
      setMessage('Could not read this Gym backup. Nothing changed.')
    }
  }

  return (
    <section className="drawing-frame border border-base-300 bg-base-100 mt-6 p-4" aria-labelledby="backup-heading">
      <h2 id="backup-heading" className="text-xl font-bold">Backup & restore</h2>
      <p className="mt-2">Your records live on this device. Clearing app data or uninstalling may remove them. Keep a backup somewhere safe.</p>
      <button type="button" className="btn btn-outline w-full mt-4" onClick={() => void exportBackup()}>Export backup</button>
      <label className="block mt-4">
        Import Gym backup
        <input type="file" accept=".json,application/json" className="file-input w-full mt-2" onChange={e => void chooseFile(e.target.files?.[0])} />
      </label>
      {backup && (
        <div className="mt-3">
          <p>{`${backup.history.length} finished workouts · ${backup.saved.length} saved workouts · ${backup.active ? '1 active workout' : 'no active workout'}`}</p>
          <p className="text-error">Restoring replaces all current training data.</p>
          <button type="button" className="btn btn-outline mt-3 w-full" disabled={saving || stale} onClick={() => setConfirm(true)}>Restore backup</button>
        </div>
      )}
      {message && <p role="status" className="mt-3">{message}</p>}
      <ConfirmDialog
        open={confirm}
        title="Replace all training data?"
        body="Export your existing data first. Restoring replaces the active workout, history, saved workouts, exercises and training settings."
        confirmLabel="Replace data"
        onCancel={() => setConfirm(false)}
        onConfirm={async () => {
          if (backup && await commit({ kind: 'restore', library: backup }, library.revision)) {
            setBackup(null)
            setMessage('Backup restored.')
          }
          setConfirm(false)
        }}
      />
    </section>
  )
}
