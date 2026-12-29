import { SettingsGroup, SettingsRow } from '@ld/mobile-ui'
import { ConfirmDialog, useToast } from '@ld/ui'
import { useState } from 'react'
import { forgetGoes } from '@/lib/tables/goes'
import { deleteMe, useMe } from '@/lib/tables/me'

/** For somebody who has joined a table: everything the server knows about them, gone. Both stores ask for this. */
export function MyTables() {
  const me = useMe()
  const toast = useToast()
  const [isAsking, setAsking] = useState(false)
  if (!me)
    return null

  async function deleteIt() {
    setAsking(false)
    try {
      await deleteMe()
      await forgetGoes()
      toast.push('Gone. Your stall and your hall are still on this phone.')
    }
    catch {
      toast.push('Couldn’t reach the tables. Try again when you’ve got signal.', 'error')
    }
  }

  return (
    <SettingsGroup label="Tables">
      <SettingsRow label="Delete my name and Sundays" description="Takes you off every table" destructive onClick={() => setAsking(true)} />
      <ConfirmDialog
        open={isAsking}
        title="Delete your name and Sundays?"
        body="You come off every table, and your takings on them are gone for good. What’s on this phone stays."
        confirmLabel="Delete them"
        onCancel={() => setAsking(false)}
        onConfirm={() => void deleteIt()}
      />
    </SettingsGroup>
  )
}
