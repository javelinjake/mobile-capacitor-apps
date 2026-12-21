import type { LeagueMemberView } from '@ld/undisclosed-fee-core'
import { BottomSheet, ListGroup, ListItem, ScreenContent, ScreenFooter } from '@ld/mobile-ui'
import { ConfirmDialog, ErrorState, LoadingState, useToast } from '@ld/ui'
import { compareNames } from '@ld/undisclosed-fee-core'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { WindowHeader } from '../../../components/game/WindowHeader'
import { gameKeys, useTable } from '../../../hooks/use-game'
import { gameApi } from '../../../lib/game/game-api'
import { formatError } from '../../../utils/format-error'
import { InvitePanel } from './InvitePanel'

/**
 * Everyone in a league. Anyone can invite a mate from here; the admin can remove a member, after being asked once. A
 * page, so a full league scrolls.
 */
export function MembersScreen() {
  const { leagueId = '' } = useParams()
  const navigate = useNavigate()
  const client = useQueryClient()
  const toast = useToast()
  const { data, error, isPending } = useTable(leagueId, 'today')
  const [removing, setRemoving] = useState<LeagueMemberView | null>(null)
  const [busy, setBusy] = useState(false)
  const [inviteOpen, setInviteOpen] = useState(false)

  if (isPending)
    return <LoadingState message="Calling the register…" />
  if (!data)
    return <ScreenContent><ErrorState title="Could not load the members" body={formatError(error)} /></ScreenContent>

  const isAdmin = data.league.isAdmin
  const members = [...data.members].sort((a, b) => Number(b.isMe) - Number(a.isMe) || Number(b.isAdmin) - Number(a.isAdmin) || compareNames(a.name, b.name))
  return (
    <>
      <WindowHeader title="Members" onBack={() => navigate(`/leagues/${leagueId}`)} />
      <ScreenContent>
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <span className="ld-display text-2xl">{data.league.name}</span>
            <span className="ld-label text-sm text-base-content/70">{`${members.length} ${members.length === 1 ? 'member' : 'members'}`}</span>
          </div>
          <ListGroup label={`Members of ${data.league.name}`} className="-mx-4 rounded-none">
            {members.map(member => (
              <ListItem
                key={member.userId}
                title={<span className="ld-display text-2xl leading-none">{member.name}</span>}
                subtitle={member.isMe || member.isAdmin ? <span className="ld-label">{[member.isMe ? 'You' : '', member.isAdmin ? 'Admin' : ''].filter(Boolean).join(' · ')}</span> : undefined}
                end={isAdmin && !member.isMe
                  ? <button type="button" className="btn btn-error btn-outline ld-display min-h-11 text-lg" aria-label={`Remove ${member.name}`} onClick={() => setRemoving(member)}>Remove</button>
                  : undefined}
              />
            ))}
          </ListGroup>
          {isAdmin ? null : <p className="text-base text-base-content/70">Only the league's admin can remove a member.</p>}
        </div>
      </ScreenContent>
      <ScreenFooter>
        <button type="button" className="btn btn-primary ld-display min-h-12 flex-1 text-xl" onClick={() => setInviteOpen(true)}>Invite a mate</button>
      </ScreenFooter>
      <BottomSheet open={inviteOpen} title="Invite a mate" onClose={() => setInviteOpen(false)}>
        <InvitePanel code={data.league.inviteCode} leagueName={data.league.name} />
      </BottomSheet>
      <ConfirmDialog
        open={removing !== null}
        title={`Remove ${removing?.name ?? 'them'}?`}
        body="They leave this league and its tables. They can join again with an invite link."
        confirmLabel="Remove"
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          if (!removing || busy)
            return
          setBusy(true)
          void gameApi.removeMember(leagueId, removing.userId)
            .then(async () => {
              await client.invalidateQueries({ queryKey: gameKeys.all })
              toast.push(`${removing.name} has been removed`, 'success')
            })
            .catch(reason => toast.push(formatError(reason), 'error'))
            .finally(() => {
              setBusy(false)
              setRemoving(null)
            })
        }}
      />
    </>
  )
}
