import { SettingsGroup, SettingsRow } from '@ld/mobile-ui'
import { ConfirmDialog, useToast } from '@ld/ui'
import { useState } from 'react'
import { deleteMe, useMe } from '@/lib/tables/me'
import { forgetScores } from '@/lib/tables/scores'

/** For somebody who has sat at a table: everything the server knows about them, gone. Both stores ask for this. */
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
      await forgetScores()
      toast.push('Gone. Your runs and your cabinet are still on this phone.')
    }
    catch {
      toast.push('Couldn’t reach the tables. Try again when you’ve got signal.', 'error')
    }
  }

  return (
    <SettingsGroup label="Tables">
      <SettingsRow label="Delete my name and scores" description="Takes you off every table" destructive onClick={() => setAsking(true)} />
      <ConfirmDialog
        open={isAsking}
        title="Delete your name and scores?"
        body="You come off every table, and your scores on them are gone for good. What’s on this phone stays."
        confirmLabel="Delete them"
        onCancel={() => setAsking(false)}
        onConfirm={() => void deleteIt()}
      />
    </SettingsGroup>
  )
}
