import type { CrewMemberView, CrewReportReason } from '@ld/pixel-pitch-core'
import { BottomSheet } from '@ld/mobile-ui'
import { useToast } from '@ld/ui'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { crewApi } from '../../api/crew-api'

const REASONS: Array<{ reason: CrewReportReason, label: string }> = [
  { reason: 'crew-name', label: 'The crew\'s name or motto' },
  { reason: 'club-name', label: 'A member\'s club name' },
  { reason: 'cheating', label: 'Cheating' },
  { reason: 'other', label: 'Something else' },
]

export interface ReportTarget {
  crewId: string
  crewName: string
  /** The members whose club name can be reported; none for a crew the player is not in. */
  members: CrewMemberView[]
  /** A member to report, picked already. */
  member?: CrewMemberView
}

/**
 * Reporting a crew or a member's club name. It goes to the Pixel Pitch team, never to the crew, and the player who
 * reports is not named to anyone.
 */
export function ReportSheet({ target, onClose }: { target: ReportTarget | null, onClose: () => void }) {
  const toast = useToast()
  const [reason, setReason] = useState<CrewReportReason>(target?.member ? 'club-name' : 'crew-name')
  const [memberId, setMemberId] = useState<string>(target?.member?.id ?? '')
  const [note, setNote] = useState('')
  const send = useMutation({ mutationFn: () => crewApi.report({ crewId: target!.crewId, reason, memberId: reason === 'club-name' ? memberId : undefined, note: note.trim() || undefined }) })
  const reportable = target?.members.filter(member => !member.self) ?? []
  const reasons = REASONS.filter(entry => entry.reason !== 'club-name' || reportable.length > 0)
  const ready = reason !== 'club-name' || Boolean(memberId)

  return (
    <BottomSheet open={Boolean(target)} title={target ? `Report ${target.crewName}` : 'Report'} onClose={onClose}>
      {target
        ? (
            <form
              className="flex flex-col gap-3 pb-2"
              onSubmit={(event) => {
                event.preventDefault()
                send.mutate(undefined, {
                  onError: error => toast.push(formatError(error), 'error'),
                  onSuccess: () => {
                    telemetry.track('crew_reported', { reason })
                    toast.push('Thanks. Your report went to the Pixel Pitch team.', 'success')
                    onClose()
                  },
                })
              }}
            >
              <fieldset className="flex flex-col gap-1.5">
                <legend className="pp-label mb-1">What is wrong?</legend>
                {reasons.map(entry => (
                  <label key={entry.reason} className="flex min-h-11 items-center gap-2">
                    <input type="radio" name="reason" className="radio radio-primary" checked={reason === entry.reason} onChange={() => setReason(entry.reason)} />
                    <span>{entry.label}</span>
                  </label>
                ))}
              </fieldset>
              {reason === 'club-name'
                ? (
                    <label className="flex flex-col gap-1">
                      <span className="pp-label">Which club</span>
                      <select className="select select-bordered min-h-11" value={memberId} onChange={event => setMemberId(event.target.value)}>
                        <option value="">Pick a club</option>
                        {reportable.map(member => <option key={member.id} value={member.id}>{member.clubName}</option>)}
                      </select>
                    </label>
                  )
                : null}
              <label className="flex flex-col gap-1">
                <span className="pp-label">Anything to add (optional)</span>
                <textarea className="textarea textarea-bordered" maxLength={300} rows={2} value={note} onChange={event => setNote(event.target.value)} />
              </label>
              <span className="text-sm text-muted">Reports go to the Pixel Pitch team, never to the crew. Nobody is told who reported.</span>
              <button type="submit" className="btn btn-primary min-h-12" disabled={!ready || send.isPending}>Send the report</button>
            </form>
          )
        : null}
    </BottomSheet>
  )
}
