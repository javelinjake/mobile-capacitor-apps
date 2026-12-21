import type { NudgeOutcome, TableResponse } from '@ld/undisclosed-fee-core'
import { ActionSheet, BottomSheet, RankList, RankRow, ScreenContent, ScreenFooter, SegmentedControl } from '@ld/mobile-ui'
import { ConfirmDialog, ErrorState, IconButton, LoadingState, useToast } from '@ld/ui'
import { formatFee } from '@ld/undisclosed-fee-core'
import { ordinal } from '@ld/utils/string/ordinal'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { WindowHeader } from '../../../components/game/WindowHeader'
import { gameKeys, useTable } from '../../../hooks/use-game'
import { useShareWhoPlayed } from '../../../hooks/use-share-who-played'
import { gameApi } from '../../../lib/game/game-api'
import { formatError } from '../../../utils/format-error'
import { InvitePanel } from './InvitePanel'
import { MateAnswers } from './MateAnswers'
import { TableHelp } from './TableHelp'

/** Past this many members the table uses shorter rows, so a league of twenty fits a screen or two. */
const COMPACT_FROM = 8

/** What the nudger is told: it went at once, or why not and whether to try again. */
function nudgeMessage(outcome: NudgeOutcome, name: string): { text: string, tone: 'success' | 'info' } {
  switch (outcome) {
    case 'delivered':
      return { text: `Nudged ${name}. It's on their phone now.`, tone: 'success' }
    case 'no-phone':
      return { text: `${name} hasn't turned on notifications, so they won't see it. Send them a message instead.`, tone: 'info' }
    case 'quiet':
      return { text: `${name} has quiet hours on. Try again in the morning.`, tone: 'info' }
    case 'switched-off':
      return { text: `${name} has switched nudges off.`, tone: 'info' }
    case 'unavailable':
      return { text: 'Nudges are not switched on yet.', tone: 'info' }
  }
}

/** A league's table: today (lowest spend first, mates yet to play with a nudge) and the week. */
export function TableScreen() {
  const { leagueId = '' } = useParams()
  const navigate = useNavigate()
  const client = useQueryClient()
  const toast = useToast()
  const [view, setView] = useState<'today' | 'week'>('today')
  const { data, error, isPending } = useTable(leagueId, view)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [renaming, setRenaming] = useState<string | null>(null)
  const [viewing, setViewing] = useState<{ userId: string, name: string } | null>(null)
  const { share, sharing } = useShareWhoPlayed(leagueId)

  // A nudge is once a day for each mate, whichever table or league it was sent from. The button locks while it is
  // sent. Once used it goes from every table kept on the phone at once, not only the one on screen; if it was not
  // used (quiet hours, switched off) the button comes back.
  const [nudging, setNudging] = useState<string[]>([])
  const nudge = (userId: string, name: string) => {
    setNudging(current => [...current, userId])
    gameApi.nudge(leagueId, userId)
      .then((result) => {
        const said = nudgeMessage(result.outcome, name)
        toast.push(said.text, said.tone)
        if (!result.nudged)
          return
        client.setQueriesData<TableResponse>({ queryKey: gameKeys.tables() }, table => table && { ...table, rows: table.rows.map(row => (row.userId === userId ? { ...row, canNudge: false } : row)) })
        void client.invalidateQueries({ queryKey: gameKeys.tables() })
      })
      .catch((reason) => {
        toast.push(formatError(reason), 'error')
        // A refusal (already nudged, already played) means the table on screen was out of date.
        void client.invalidateQueries({ queryKey: gameKeys.tables() })
      })
      .finally(() => setNudging(current => current.filter(id => id !== userId)))
  }

  const isAdmin = data?.league.isAdmin ?? false
  const mine = data?.rows.find(row => row.isMe)
  // A mate's five can be opened from today's table, once you have played your own.
  const canOpen = data?.view === 'today' && Boolean(mine?.played)
  return (
    <>
      <WindowHeader
        title={data?.league.name ?? 'League'}
        onBack={() => navigate('/leagues')}
        actions={<IconButton icon="share" label="Share who's played" disabled={sharing} onClick={() => void share()} />}
      />
      <ScreenContent>
        <div className="-mx-4 flex flex-col gap-4">
          <div className="px-4">
            <SegmentedControl variant="blocks" label="Table" value={view} onChange={value => setView(value as 'today' | 'week')} options={[{ value: 'today', label: 'Today' }, { value: 'week', label: 'Week' }]} />
          </div>
          <div className="ld-label -my-2 flex items-center justify-between px-4 text-sm text-base-content/70">
            <span className="flex items-center">
              Lowest spend wins
              <IconButton icon="info" label={view === 'today' ? 'How today\'s table works' : 'How the week table works'} onClick={() => setHelpOpen(true)} />
            </span>
            <span>Spend</span>
          </div>
          {isPending ? <LoadingState inline message="Drawing the table…" /> : null}
          {!isPending && !data ? <div className="px-4"><ErrorState title="Could not load the table" body={formatError(error)} /></div> : null}
          {data
            ? (
                // Keyed by the view the rows are for, so every row slides in again when the table changes, not only
                // the ones whose place moved.
                <RankList key={data.view} label={`${data.league.name} ${data.view === 'today' ? 'today' : 'this week'}`} className="pr-4">
                  {data.rows.map((row, index) => {
                    const compact = data.rows.length > COMPACT_FROM
                    const pending = data.view === 'today' && !row.played
                    const note = row.isMe
                      ? 'You'
                      : pending
                        ? 'Yet to play'
                        : data.view === 'week'
                          ? (row.daysMissed ? `${row.daysMissed} missed` : row.played ? 'Played today' : 'Today to play')
                          : row.rank === 1
                            ? 'Leads the day'
                            : row.panicBuys ? `${row.panicBuys} panic ${row.panicBuys === 1 ? 'buy' : 'buys'}` : ''
                    return (
                      <RankRow
                        key={row.userId}
                        rank={pending ? null : row.rank}
                        // The first few slide in one by one; the rest of a long table come with them.
                        delay={100 + Math.min(index, 6) * 90}
                        compact={compact}
                        emphasis={pending ? 'pending' : row.rank === 1 ? 'leader' : row.isMe ? 'self' : 'none'}
                        title={<span className="leading-none">{row.name}</span>}
                        subtitle={note ? <span className="ld-label">{note}</span> : undefined}
                        value={row.spend === null ? undefined : formatFee(row.spend)}
                        onSelect={canOpen && row.played ? () => setViewing({ userId: row.userId, name: row.isMe ? 'Your' : `${row.name}'s` }) : undefined}
                        selectLabel={`${row.isMe ? 'You' : row.name}${row.rank ? `, ${ordinal(row.rank)}` : ''}${row.spend === null ? '' : `, ${formatFee(row.spend)}`}. See ${row.isMe ? 'your' : 'their'} answers`}
                        action={row.canNudge ? <button type="button" className={`btn btn-error ld-display min-h-11 ${compact ? 'text-lg' : 'text-xl'}`} disabled={nudging.includes(row.userId)} onClick={() => nudge(row.userId, row.name)}>Nudge</button> : undefined}
                      />
                    )
                  })}
                </RankList>
              )
            : null}
        </div>
      </ScreenContent>
      {/* The league's actions never scroll: in a league of twenty they are still in reach, with the table behind. */}
      <ScreenFooter className="flex-col">
        {/* In a long table your own row can be off screen: where you stand stays in view. */}
        {mine && data && data.rows.length > COMPACT_FROM
          ? (
              <div className="flex items-baseline justify-between">
                <span className="ld-label text-base text-base-content/70">{mine.rank === null ? 'You' : `You're ${ordinal(mine.rank)} of ${data.rows.length}`}</span>
                <span className="ld-display text-2xl">{mine.spend === null ? (data.view === 'today' ? 'Yet to play' : '–') : formatFee(mine.spend)}</span>
              </div>
            )
          : null}
        {/* The labels are sized to the screen's width: both fit beside the cog at 320px, and are full size from 375px. */}
        <div className="flex gap-2">
          <Link to={`/leagues/${leagueId}/reveal`} className="btn btn-primary ld-display min-h-12 min-w-0 flex-1 whitespace-nowrap px-1 text-[clamp(0.875rem,4.6vw,1.125rem)]">Today's answers</Link>
          <button type="button" className="btn btn-neutral ld-display min-h-12 min-w-0 flex-1 whitespace-nowrap px-1 text-[clamp(0.875rem,4.6vw,1.125rem)]" onClick={() => setInviteOpen(true)}>Invite a mate</button>
          <IconButton icon="settings" label="League settings" className="btn-outline min-h-12 min-w-12" onClick={() => setMenuOpen(true)} />
        </div>
      </ScreenFooter>
      <BottomSheet open={helpOpen} title={view === 'today' ? 'Today\'s table' : 'The week table'} onClose={() => setHelpOpen(false)}>
        <TableHelp view={view} canOpen={canOpen} />
      </BottomSheet>
      <BottomSheet open={inviteOpen} title="Invite a mate" onClose={() => setInviteOpen(false)}>
        {data ? <InvitePanel code={data.league.inviteCode} leagueName={data.league.name} /> : null}
      </BottomSheet>
      <BottomSheet open={viewing !== null} title={`${viewing?.name ?? ''} five today`} onClose={() => setViewing(null)}>
        {viewing ? <MateAnswers leagueId={leagueId} userId={viewing.userId} /> : null}
      </BottomSheet>
      <ActionSheet
        open={menuOpen}
        title="League settings"
        onClose={() => setMenuOpen(false)}
        actions={[
          ...(isAdmin
            ? [{ label: 'Rename the league', onSelect: () => setRenaming(data?.league.name ?? '') }]
            : []),
          { label: isAdmin ? 'Manage members' : 'Members', onSelect: () => navigate(`/leagues/${leagueId}/members`) },
          { label: 'Leave the league', destructive: true, onSelect: () => setLeaveOpen(true) },
        ]}
      />
      <BottomSheet open={renaming !== null} title="Rename the league" onClose={() => setRenaming(null)}>
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            void gameApi.renameLeague(leagueId, renaming ?? '')
              .then(() => client.invalidateQueries({ queryKey: gameKeys.all }))
              .then(() => setRenaming(null))
              .catch(reason => toast.push(formatError(reason), 'error'))
          }}
        >
          <label htmlFor="rename" className="ld-label text-sm text-base-content/70">League name</label>
          <input id="rename" data-autofocus className="input ld-display h-14 w-full border-0 bg-neutral text-2xl text-neutral-content" maxLength={30} value={renaming ?? ''} onChange={event => setRenaming(event.target.value)} />
          <button type="submit" className="btn btn-primary ld-display min-h-14 text-2xl" disabled={(renaming ?? '').trim().length < 2}>Save</button>
        </form>
      </BottomSheet>
      <ConfirmDialog
        open={leaveOpen}
        title="Leave the league?"
        body="Your results stay in the other leagues you are in. You can join again with an invite link."
        confirmLabel="Leave"
        onCancel={() => setLeaveOpen(false)}
        onConfirm={() => {
          void gameApi.leaveLeague(leagueId)
            .then(async () => {
              await client.invalidateQueries({ queryKey: gameKeys.all })
              navigate('/leagues')
            })
            .catch(reason => toast.push(formatError(reason), 'error'))
            .finally(() => setLeaveOpen(false))
        }}
      />
    </>
  )
}
