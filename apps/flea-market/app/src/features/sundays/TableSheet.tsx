import type { TableView } from '@ld/flea-market-core'
import { BottomSheet } from '@ld/mobile-ui'
import { copyText, share } from '@ld/native'
import { ConfirmDialog, useToast } from '@ld/ui'
import { useState } from 'react'
import { inviteTo } from '@/lib/tables/invite'
import { sayRefusal } from '@/lib/tables/refusals'
import { useTableMove } from '@/lib/tables/use-tables'

/** A table’s code, to send to somebody, and the way out. */
export function TableSheet({ table, date, onClose }: { table: TableView | null, date: string, onClose: () => void }) {
  const toast = useToast()
  const [isLeaving, setLeaving] = useState(false)
  const move = useTableMove(date, null)

  async function invite(to: TableView) {
    const invitation = inviteTo(to)
    if (await share(invitation) !== 'unavailable')
      return
    const { text, url } = invitation
    toast.push(await copyText(url ? `${text}\n${url}` : text) === 'copied' ? 'Copied. Send it to somebody.' : `The code is ${to.code}`)
  }

  function leave({ id }: TableView) {
    setLeaving(false)
    move.mutate({ kind: 'leave', table: id }, {
      onSuccess: onClose,
      onError: error => toast.push(sayRefusal(error), 'error'),
    })
  }

  return (
    <>
      <BottomSheet open={table !== null} title={table?.name ?? ''} onClose={onClose}>
        {table
          ? (
              <div className="mx-auto flex max-w-md flex-col gap-3 pb-1">
                <p className="text-lg">Anybody with this code can join in.</p>
                <p className="big-words selectable rounded-2xl bg-white py-4 text-center text-[1.75rem] tracking-widest">{table.code}</p>
                <button type="button" className="btn btn-primary btn-main mt-1 w-full" onClick={() => void invite(table)}>Send the code</button>
                <button type="button" className="btn btn-ghost btn-words w-full" disabled={move.isPending} onClick={() => setLeaving(true)}>Leave this table</button>
              </div>
            )
          : null}
      </BottomSheet>
      <ConfirmDialog
        open={isLeaving && table !== null}
        title={`Leave ${table?.name ?? 'the table'}?`}
        body="Your name and your Sundays come off it. You can join again with the code."
        confirmLabel="Leave"
        onCancel={() => setLeaving(false)}
        onConfirm={() => table && leave(table)}
      />
    </>
  )
}
