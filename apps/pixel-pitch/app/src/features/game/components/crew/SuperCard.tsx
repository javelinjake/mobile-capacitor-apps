import type { GameResponse, SuperWeekView } from '@ld/pixel-pitch-core'
import { markName } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { formatNumber } from '@ld/utils/number/format-number'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Link } from 'react-router'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { crewApi } from '../../api/crew-api'
import { CABINETS } from '../../lib/cabinets'
import { trackSuperEntry } from '../../lib/crew-telemetry'
import { goWords, kickoffWords, untilWords } from '../../lib/crew-words'
import { useServerNow } from '../../lib/server-clock'
import { useRefetchAt } from '../../lib/use-refetch-at'
import { useGameAction } from '../../mutations/use-game-action'
import { crewKeys, useCrewSuper } from '../../queries/use-crew'
import { useGameConfig } from '../../queries/use-game'
import { RewardText } from '../RewardText'

const RESULT_TONE = { win: 'text-success', draw: 'text-warning', loss: 'text-error' } as const
/** "19:00", in the phone's own time. */
const clock = (at: number) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

/** The chest for a settled week the player helped beat: what is in it, and the button to open it. */
function Chest({ week, label }: { week: SuperWeekView, label: string }) {
  const toast = useToast()
  const client = useQueryClient()
  const claim = useGameAction((which: number) => crewApi.claimSuperChest(which))
  return (
    <div className="flex flex-col gap-2 bg-raised p-3 shadow-[inset_0_0_0_3px_var(--color-primary)]" aria-label={label}>
      <span className="font-bold text-primary">{label}</span>
      <span className="flex flex-wrap gap-x-3">{week.chest.map(reward => <RewardText key={`${reward.kind}-${reward.amount}`} reward={reward} />)}</span>
      <button
        type="button"
        data-sound="collect"
        className="btn btn-primary min-h-12"
        disabled={claim.isPending}
        onClick={() => claim.mutate(week.week, {
          onError: error => toast.push(formatError(error), 'error'),
          onSuccess: () => {
            telemetry.track('crew_chest_opened', { mode: 'super' })
            toast.push('Chest opened. Rewards added to your club.', 'success')
            void client.invalidateQueries({ queryKey: crewKeys.super() })
          },
        })}
      >
        Open the chest
      </button>
    </div>
  )
}

/**
 * The Super Computer Clash on the crew page. Before Saturday's kick-off: this week's machine (its Mark, style, rating,
 * entry rating and target), a countdown, who is in on their line-up and who is close, and the player's one arcade go.
 * After: the crew's total against the target, everyone's part, and the chest. Last week's chest waits here too.
 */
export function SuperCard({ game }: { game: GameResponse }) {
  const now = useServerNow(game)
  const { crews } = useGameConfig()
  const query = useCrewSuper(true)
  useEffect(() => trackSuperEntry(query.data), [query.data])
  // At kick-off the goes close, and a few minutes later the result is in: ask again then.
  const current = query.data?.current
  useRefetchAt(current && !current.settled ? [current.kickoffAt, current.settlesAt] : undefined, query.refetch, game)
  if (query.isPending)
    return <section className="bg-base-100 p-3 text-muted shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Super Computer">Loading the Super Computer…</section>
  if (query.isError || !query.data)
    return null
  const { current: week, previous } = query.data
  const cabinet = CABINETS.find(entry => entry.cabinet === week.cabinet)
  const me = week.members.find(member => member.self)
  const mine = me ? week.lines?.find(line => line.clubName === me.clubName) ?? null : null
  const qualified = week.lines?.filter(line => line.qualified).length ?? week.members.filter(member => member.in).length

  return (
    <section className="flex flex-col gap-3 bg-base-100 p-3 shadow-[inset_0_0_0_3px_var(--color-accent)]" aria-label="Super Computer">
      {previous?.claim === 'ready' ? <Chest week={previous} label={`Last week's chest: you beat ${previous.markName}`} /> : null}

      <div className="flex items-baseline justify-between gap-2">
        <span className="pp-label">Super Computer</span>
        <span className="pp-label">{week.settled ? 'Full time' : kickoffWords(week.kickoffAt)}</span>
      </div>
      <h2 className="text-accent">{`MAINFRAME ${week.markName}`}</h2>
      <span className="text-sm">{week.styleLabel}</span>
      <div className="grid grid-cols-3 gap-2 text-center">
        <span className="flex flex-col bg-base-200 py-1.5">
          <span className="text-lg font-bold tabular-nums">{week.rating}</span>
          <span className="pp-label">Rating</span>
        </span>
        <span className="flex flex-col bg-base-200 py-1.5">
          <span className="text-lg font-bold text-primary tabular-nums">{week.entry}</span>
          <span className="pp-label">Entry</span>
        </span>
        <span className="flex flex-col bg-base-200 py-1.5">
          <span className="text-lg font-bold tabular-nums">{week.target}</span>
          <span className="pp-label">Target</span>
        </span>
      </div>

      {!week.settled && now >= week.kickoffAt
        ? <span className="text-sm" role="status">{`Kicked off at ${clock(week.kickoffAt)}. Every game is being played: the result is in at ${clock(week.settlesAt)}.`}</span>
        : null}
      {!week.settled && now < week.kickoffAt
        ? (
            <>
              <span className="text-sm text-muted">{`One game for the whole crew, ${kickoffWords(week.kickoffAt)}, in ${untilWords(week.kickoffAt - now)}. Every member whose line-up is ${week.entry} or more plays; goals, wins and arcade goes add up against the target. Join by Thursday night to play.`}</span>
              {week.members.length < crews.minMembers
                ? <span className="bg-warning/15 px-2 py-1 text-sm text-warning">{`A crew needs ${crews.minMembers} members to take it on. Invite ${crews.minMembers - week.members.length} more by Thursday night.`}</span>
                : null}
              {me
                ? (
                    <span className={`font-bold ${me.in ? 'text-success' : 'text-warning'}`} role="status">
                      {me.late ? 'You joined on Friday or later: you play from next week.' : me.in ? `You're in: your line-up is ${formatNumber(me.lineupScore, { decimals: 1 })}.` : `You need +${formatNumber(me.short, { decimals: 1 })} on your line-up to play. Train or merge your starters.`}
                    </span>
                  )
                : null}
              {week.canGo
                ? <Link to="/crew/super/play" className="btn btn-accent min-h-12 font-display text-xs">{`Your arcade go: ${cabinet?.name ?? week.cabinet}`}</Link>
                : week.myGo?.open && game.club.state.ticket?.kind === 'super'
                  ? <Link to="/crew/super/play" className="btn btn-accent min-h-12 font-display text-xs">Back to your arcade go</Link>
                  : week.myGo
                    ? <span className="text-sm">{`Your go: ${goWords(week.myGo)}${week.myGo.open || week.myGo.held ? '' : '. It counts on Saturday.'}`}</span>
                    : null}
              <ul className="flex flex-col gap-1" aria-label="Who plays">
                {week.members.map(member => (
                  <li key={member.id} className="flex min-h-9 items-center gap-2 border-b border-base-300 text-sm">
                    <span className={`w-5 text-center font-bold ${member.in ? 'text-success' : 'text-muted'}`} aria-hidden="true">{member.in ? '✓' : '·'}</span>
                    <span className="min-w-0 flex-1 truncate">{member.self ? `${member.clubName} (you)` : member.clubName}</span>
                    <span className="tabular-nums">{formatNumber(member.lineupScore, { decimals: 1 })}</span>
                    <span className={`w-24 text-right ${member.in ? 'text-success' : 'text-warning'}`}>{member.late ? 'next week' : member.in ? 'in' : `needs +${formatNumber(member.short, { decimals: 1 })}`}</span>
                  </li>
                ))}
              </ul>
              <span className="text-sm text-muted">{`${qualified} of ${week.members.length} in on their line-up now.`}</span>
            </>
          )
        : null}
      {week.settled
        ? (
            <>
              <div className="flex flex-col gap-1" aria-label="Result">
                <div className="flex items-baseline justify-between">
                  <span className={`font-display text-sm ${week.beaten ? 'text-success' : 'text-error'}`} role="status">{week.beaten ? 'Beaten!' : 'Not this time'}</span>
                  <span className="tabular-nums">{`${week.points} of ${week.target}`}</span>
                </div>
                <div className="h-2.5 bg-base-200" role="meter" aria-label="Points against the target" aria-valuenow={week.points ?? 0} aria-valuemin={0} aria-valuemax={week.target}>
                  <div className={`h-full ${week.beaten ? 'bg-success' : 'bg-warning'}`} style={{ width: `${Math.min(100, ((week.points ?? 0) / week.target) * 100)}%` }} />
                </div>
                <span className="text-sm text-muted">
                  {week.beaten
                    ? `Next week: ${markName(week.mark + 1)}, stronger and asking more.`
                    : (week.lines?.length ?? 0) < crews.minMembers
                        ? `Too few in the crew at kick-off: it takes ${crews.minMembers}. The same Mark comes back next week.`
                        : 'The same Mark comes back next week.'}
                </span>
              </div>
              <ul className="flex flex-col gap-1" aria-label="Everyone's part">
                {(week.lines ?? []).map(line => (
                  <li key={line.id} className="flex min-h-9 items-center gap-2 border-b border-base-300 text-sm">
                    <span className="min-w-0 flex-1 truncate">{line.clubName}</span>
                    {line.qualified
                      ? (
                          <>
                            <span className={`tabular-nums ${line.result ? RESULT_TONE[line.result] : ''}`}>{`${line.goalsFor}–${line.goalsAgainst}`}</span>
                            <span className="w-14 text-right font-bold tabular-nums">{`${line.points} pts`}</span>
                          </>
                        )
                      : <span className="text-muted">{line.miss === 'late' ? 'joined late' : `line-up ${formatNumber(line.lineupScore, { decimals: 1 })}`}</span>}
                  </li>
                ))}
              </ul>
              {week.claim === 'ready'
                ? <Chest week={week} label={`You beat ${week.markName}: your chest`} />
                : week.claim === 'claimed'
                  ? <span className="text-sm text-success">Chest taken.</span>
                  : week.beaten && mine && !mine.qualified
                    ? <span className="text-sm text-muted">The chest is for those who played. Reach the entry rating to share it next time.</span>
                    : null}
            </>
          )
        : null}
    </section>
  )
}
