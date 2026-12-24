import { ConfirmDialog, useToast } from '@ld/ui'
import { useState } from 'react'

/** Takes somebody off the trial table and deletes them from the server. On the table itself, and in Settings. */
export function LeaveTable({ words, className = 'btn btn-plain', onLeft }: { words: string, className?: string, onLeft?: () => void }) {
  const toast = useToast()
  const [isAsking, setAsking] = useState(false)
  const [isLeaving, setLeaving] = useState(false)

  async function leave() {
    setAsking(false)
    setLeaving(true)
    try {
      // The only part of the game that needs the api client, so it loads when it is wanted.
      const { leaveTable } = await import('@/lib/trial/table')
      await leaveTable()
      toast.push('You’re off the table, and your name and times are deleted.')
      onLeft?.()
    }
    catch {
      toast.push('Couldn’t reach the table. Try again when you’ve got signal.', 'error')
      setLeaving(false)
    }
  }

  return (
    <>
      <button type="button" className={className} disabled={isLeaving} onClick={() => setAsking(true)}>{words}</button>
      <ConfirmDialog
        open={isAsking}
        title="Leave the table?"
        body="Your name and times are deleted from our server and your mates won’t see them. Trials you’ve won stay won."
        confirmLabel="Leave the table"
        onCancel={() => setAsking(false)}
        onConfirm={() => void leave()}
      />
    </>
  )
}
