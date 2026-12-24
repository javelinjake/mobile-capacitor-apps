import type { Crew } from '@ld/one-lap-core'
import { BottomSheet } from '@ld/mobile-ui'
import { ConfirmDialog, useToast } from '@ld/ui'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { chooseCrew } from '@/lib/race/crew-choice'
import { problemWords } from '@/lib/race/refusal'
import { useCrewChanges } from '@/lib/race/use-crews'
import { useInviteSender } from '@/lib/share/use-send'

/** One of your groups: its tables, its link, and the way out. */
export function CrewSheet({ crew, onClose }: { crew: Crew | null, onClose: () => void }) {
  const navigate = useNavigate()
  const toast = useToast()
  const send = useInviteSender()
  const { leave } = useCrewChanges()
  const [isLeaving, setLeaving] = useState(false)

  function open(path: string) {
    chooseCrew(crew!.id)
    void navigate(path)
  }

  return (
    <>
      <BottomSheet open={crew !== null && !isLeaving} title={crew?.name ?? ''} onClose={onClose}>
        {crew
          ? (
              <div className="flex flex-col gap-2.5">
                <p>
                  Code
                  <strong className="ml-2 select-text text-xl">{crew.code}</strong>
                </p>
                <button type="button" className="btn btn-primary btn-go" onClick={() => void send(crew)}>Send the link</button>
                <div className="flex gap-2.5">
                  <button type="button" className="btn btn-side" onClick={() => open('/table')}>Today</button>
                  <button type="button" className="btn btn-side" onClick={() => open('/week')}>This week</button>
                </div>
                <button type="button" className="btn btn-words" onClick={() => setLeaving(true)}>Leave this group</button>
              </div>
            )
          : null}
      </BottomSheet>
      <ConfirmDialog
        open={crew !== null && isLeaving}
        title={`Leave ${crew?.name ?? ''}?`}
        body="Your times come out of its tables, and you’ll need the link to get back in."
        confirmLabel="Leave"
        onCancel={() => setLeaving(false)}
        onConfirm={() => {
          leave.mutate(crew!.id, { onError: error => toast.push(problemWords(error), 'error') })
          setLeaving(false)
          onClose()
        }}
      />
    </>
  )
}
