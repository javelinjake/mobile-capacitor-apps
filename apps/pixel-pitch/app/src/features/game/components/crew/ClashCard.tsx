import type { ClashMemberLine, ClashTodayDuel, ClashView, GameResponse, LineupSnapshot, MatchResult } from '@ld/pixel-pitch-core'
import { bestFormation, clashBoundaries, FORMATIONS, snapshotSide } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { formatNumber } from '@ld/utils/number/format-number'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { crewApi } from '../../api/crew-api'
import { CABINETS } from '../../lib/cabinets'
import { squadPool } from '../../lib/club'
import { trackClashView } from '../../lib/crew-telemetry'
import { goWords, untilWords } from '../../lib/crew-words'
import { useServerNow } from '../../lib/server-clock'
import { useRefetchAt } from '../../lib/use-refetch-at'
import { useGameAction } from '../../mutations/use-game-action'
import { crewKeys, useCrewClash } from '../../queries/use-crew'
import { useCatalogue, useGameConfig } from '../../queries/use-game'
import { RewardText } from '../RewardText'
import { ReportSheet } from './ReportSheet'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const RESULT_WORD: Record<MatchResult, string> = { win: 'Won', draw: 'Drew', loss: 'Lost' }
const RESULT_TONE: Record<MatchResult, string> = { win: 'text-success', draw: 'text-warning', loss: 'text-error' }
const RESULT_LETTER: Record<MatchResult, string> = { win: 'W', draw: 'D', loss: 'L' }

/** "20:00", in the phone's own time. */
const clock = (at: number) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
const points = (value: number, places = 1) => formatNumber(value, { decimals: Number.isInteger(value) ? 0 : places })

/** The score line, to one place, or two when one place would show a lead as level ("8.4–8.4" beside a win). */
function scoreline(view: ClashView) {
  const short = [points(view.us.score), points(view.them.score)]
  const places = short[0] === short[1] && view.standing !== 'draw' ? 2 : 1
  return `${points(view.us.score, places)}–${points(view.them.score, places)}`
}

/** A played duel, in words: the result, and why when it was a walkover. */
function playedWords(played: NonNullable<ClashTodayDuel['played']>) {
  const line = `${RESULT_WORD[played.result]} ${played.goalsFor}–${played.goalsAgainst}`
  if (!played.walkover)
    return line
  return played.result === 'win' ? `${line}: a walkover, they left their crew` : `${line}: a walkover, you left the crew before kick-off`
}

/** The five slots of a line-up, with a key each. */
const slotsOf = (lineup: LineupSnapshot) => FORMATIONS[lineup.formation].roles.map((role, slot) => ({ id: `${role}-${slot}`, role, rating: lineup.players[slot]?.rating ?? null }))

/** A member's results through the week, Monday first, with a key each. */
const resultsOf = (member: ClashMemberLine) => member.days.flatMap(day => day.results.map((result, game) => ({ id: `${day.weekday}-${game}`, result })))

function opponentWords(view: ClashView) {
  if (view.kind === 'house')
    return 'A computer crew made to match yours: there was no free crew close enough this week.'
  if (view.kind === 'ghost')
    return `The ghost of ${view.them.name}: their line-ups this week, played by the computer.`
  return view.step === 'wide' ? 'The closest crew free this week.' : 'A crew close to yours in size and strength.'
}

/** The chest for a Clash week: what is in it, and the button to open it. */
function Chest({ view, label }: { view: ClashView, label: string }) {
  const toast = useToast()
  const client = useQueryClient()
  const claim = useGameAction((week: number) => crewApi.claimClashChest(week))
  return (
    <div className="flex flex-col gap-2 bg-raised p-3 shadow-[inset_0_0_0_3px_var(--color-primary)]" aria-label={label}>
      <span className="font-bold text-primary">{label}</span>
      <span className="flex flex-wrap gap-x-3">{view.chest.map(reward => <RewardText key={`${reward.kind}-${reward.amount}`} reward={reward} />)}</span>
      <button
        type="button"
        data-sound="collect"
        className="btn btn-primary min-h-12"
        disabled={claim.isPending}
        onClick={() => claim.mutate(view.week, {
          onError: error => toast.push(formatError(error), 'error'),
          onSuccess: () => {
            telemetry.track('crew_chest_opened', { mode: 'clash' })
            toast.push('Chest opened. Rewards added to your club.', 'success')
            void client.invalidateQueries({ queryKey: crewKeys.clash() })
          },
        })}
      >
        Open the chest
      </button>
    </div>
  )
}

/** One of today's duels: who, and their line-up from the reveal, with the best reply from the player's squad. */
function Duel({ duel, game, revealAt, kickoffAt, now }: { duel: ClashTodayDuel, game: GameResponse, revealAt: number, kickoffAt: number, now: number }) {
  const config = useGameConfig()
  const { lookup } = useCatalogue()
  const pool = useMemo(() => squadPool(game.cards, lookup, config), [game.cards, lookup, config])
  const reply = useMemo(() => {
    if (!duel.lineup || duel.played)
      return null
    const options = bestFormation(pool, snapshotSide(duel.lineup, config), config)
    const best = options[0]
    const current = options.find(option => option.formation === game.club.state.formation)
    return best && current && best.formation !== game.club.state.formation && best.points - current.points > 0.02 ? best : null
  }, [duel.lineup, duel.played, pool, config, game.club.state.formation])

  return (
    <section className="flex flex-col gap-2 bg-base-200 p-2" aria-label={`Your duel against ${duel.opponent}`}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="min-w-0 truncate font-bold">{`v ${duel.opponent}`}</span>
        <span className="text-sm tabular-nums">{`${formatNumber(duel.myScore, { decimals: 1 })} v ${formatNumber(duel.opponentScore, { decimals: 1 })}`}</span>
      </div>
      {duel.played
        ? <span className={`font-display text-sm ${RESULT_TONE[duel.played.result]}`} role="status">{playedWords(duel.played)}</span>
        : duel.lineup
          ? (
              <>
                <span className="text-sm">{`They play ${FORMATIONS[duel.lineup.formation].name}. Kick-off at ${clock(kickoffAt)}, in ${untilWords(kickoffAt - now)}.`}</span>
                <ul className="grid grid-cols-5 gap-1 text-center text-xs" aria-label="Their line-up">
                  {slotsOf(duel.lineup).map(slot => (
                    <li key={slot.id} className="flex flex-col bg-base-100 py-1">
                      <span className="pp-label">{slot.role}</span>
                      <span className="font-bold tabular-nums">{slot.rating ?? '–'}</span>
                    </li>
                  ))}
                </ul>
                {reply
                  ? <span className="text-sm text-accent" role="note">{`${FORMATIONS[reply.formation].name} is your best reply to their ${FORMATIONS[duel.lineup.formation].name}.`}</span>
                  : <span className="text-sm text-success">Your formation is already a good reply.</span>}
                <Link to="/squad" className="btn btn-outline btn-sm min-h-11">Change your line-up</Link>
              </>
            )
          : <span className="text-sm text-muted">{`Their line-up is shown at ${clock(revealAt)}, two hours before kick-off at ${clock(kickoffAt)}. Your line-up then is the one that plays.`}</span>}
    </section>
  )
}

/**
 * The Crew Clash on the crew page: the week's opponent and score, the six duel days, today's duel (the opponent's
 * line-up from 18:00, with the best reply from the squad), the arcade day's go, everyone's part, and at full time the
 * result and the chest. Last week's chest waits here too.
 */
export function ClashCard({ game }: { game: GameResponse }) {
  const now = useServerNow(game)
  const { crews } = useGameConfig()
  const query = useCrewClash(true)
  const [reporting, setReporting] = useState(false)
  // The view changes by itself at 18:00, 20:00, an arcade day's close and full time: ask again then.
  useRefetchAt(query.data?.current ? clashBoundaries(query.data.current, query.data.asOf)[0] : undefined, query.refetch, game)
  useEffect(() => trackClashView(query.data), [query.data])
  if (query.isPending)
    return <section className="bg-base-100 p-3 text-muted shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Crew Clash">Loading the Crew Clash…</section>
  if (query.isError || !query.data)
    return null
  const { current: view, previous, waiting } = query.data
  const lastChest = previous?.claim === 'ready' ? <Chest view={previous} label={`Last week's Clash chest: ${RESULT_WORD[previous.result!].toLowerCase()} against ${previous.them.name}`} /> : null

  if (!view) {
    return (
      <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_3px_var(--color-primary)]" aria-label="Crew Clash">
        {lastChest}
        <span className="pp-label">Crew Clash</span>
        <span className="text-sm">
          {waiting
            ? `A crew needs ${waiting.needed} members to play the Clash. Invite ${waiting.needed - waiting.members} more: an opponent is found the moment you have them, until Saturday's kick-off.`
            : 'No Clash for your crew this week: there are no duel days left to play. The next opponent is drawn on Monday.'}
        </span>
      </section>
    )
  }

  const cabinet = view.arcade ? CABINETS.find(entry => entry.cabinet === view.arcade!.cabinet) : undefined
  const ahead = view.standing === 'win' ? 'text-success' : view.standing === 'loss' ? 'text-error' : ''
  const goTicket = game.club.state.ticket?.kind === 'clash'

  return (
    <section className="flex flex-col gap-3 bg-base-100 p-3 shadow-[inset_0_0_0_3px_var(--color-primary)]" aria-label="Crew Clash">
      {lastChest}
      <div className="flex items-baseline justify-between gap-2">
        <span className="pp-label">Crew Clash</span>
        <span className="pp-label">{view.settled ? 'Full time' : `Full time Sunday ${clock(view.fullTimeAt)}`}</span>
      </div>
      <h2 className="text-primary">{`v ${view.them.name}`}</h2>
      <span className="text-sm text-muted">{opponentWords(view)}</span>
      {view.kind !== 'house'
        ? <button type="button" className="btn btn-ghost btn-xs min-h-11 self-start text-muted" onClick={() => setReporting(true)}>Report their name</button>
        : null}
      <ReportSheet key={reporting ? view.them.id : 'closed'} target={reporting ? { crewId: view.them.id, crewName: view.them.name, members: [] } : null} onClose={() => setReporting(false)} />
      <div className="flex items-center justify-center gap-3" aria-label="Score">
        <span className="min-w-0 flex-1 truncate text-right text-sm">{view.us.name}</span>
        <span className={`font-display text-xl tabular-nums ${ahead}`}>{scoreline(view)}</span>
        <span className="min-w-0 flex-1 truncate text-sm">{view.them.name}</span>
      </div>

      <ol className="grid grid-cols-6 gap-1 text-center text-xs" aria-label="Duel days">
        {view.days.map(day => (
          <li key={day.weekday} className={`flex flex-col gap-0.5 py-1 ${view.today?.weekday === day.weekday ? 'bg-primary/15 shadow-[inset_0_0_0_2px_var(--color-primary)]' : 'bg-base-200'}`}>
            <span className="pp-label">{DAYS[day.weekday]}</span>
            <span className="tabular-nums">{day.played ? `${day.ours}–${day.theirs}` : '·'}</span>
            {day.arcade ? <span className={day.arcade.won === true ? 'text-success' : day.arcade.won === false ? 'text-error' : 'text-muted'}>{day.arcade.closed ? (day.arcade.won === true ? 'Arcade ✓' : day.arcade.won === false ? 'Arcade ✗' : 'Arcade =') : 'Arcade'}</span> : null}
          </li>
        ))}
      </ol>
      <span className="text-sm text-muted">{`Each day every member plays one duel against a member of theirs with a similar line-up. A win is ${crews.clash.winPoints} points, a draw ${crews.clash.drawPoints}; on arcade days the crew whose best ${crews.clash.arcadeBest} add up to more gets ${crews.clash.arcadePoints} points.`}</span>

      {view.today && view.today.duels.length > 0
        ? (
            <div className="flex flex-col gap-2" aria-label="Today's duel">
              <span className="pp-label">{`Today, ${DAYS[view.today.weekday]}`}</span>
              {view.today.duels.map(duel => <Duel key={duel.opponent} duel={duel} game={game} revealAt={view.today!.revealAt} kickoffAt={view.today!.kickoffAt} now={now} />)}
            </div>
          )
        : !view.settled && view.today
            ? <span className="text-sm text-muted">You are not in today's draw: you joined after it was made. You play from tomorrow.</span>
            : null}

      {view.arcade
        ? view.arcade.canGo
          ? <Link to="/crew/clash/play" className="btn btn-accent min-h-12 font-display text-xs">{`Arcade day: ${cabinet?.name ?? view.arcade.cabinet}`}</Link>
          : view.arcade.myGo?.open && goTicket
            ? <Link to="/crew/clash/play" className="btn btn-accent min-h-12 font-display text-xs">Back to your arcade go</Link>
            : view.arcade.myGo
              ? <span className="text-sm">{`Your arcade go: ${goWords(view.arcade.myGo)} Your crew's best ten count, until ${clock(view.arcade.closesAt)}.`}</span>
              : null
        : null}

      {view.settled && view.result
        ? <span className={`font-display text-sm ${RESULT_TONE[view.result]}`} role="status">{view.result === 'win' ? 'Your crew won the Clash!' : view.result === 'draw' ? 'A draw this week.' : 'Not this time.'}</span>
        : null}

      <ul className="flex flex-col gap-1" aria-label="Everyone's part">
        {view.members.map(member => (
          <li key={member.id} className="flex min-h-9 items-center gap-2 border-b border-base-300 text-sm">
            <span className="min-w-0 flex-1 truncate">{member.self ? `${member.clubName} (you)` : member.clubName}</span>
            <span className="flex gap-0.5 font-mono text-xs" aria-label="Results">
              {resultsOf(member).map(entry => <span key={entry.id} className={RESULT_TONE[entry.result]}>{RESULT_LETTER[entry.result]}</span>)}
            </span>
            <span className="w-14 text-right font-bold tabular-nums">{`${member.points} pts`}</span>
          </li>
        ))}
      </ul>

      {view.claim === 'ready'
        ? <Chest view={view} label={`Your Clash chest: ${RESULT_WORD[view.result!].toLowerCase()} against ${view.them.name}`} />
        : view.claim === 'claimed'
          ? <span className="text-sm text-success">Chest taken.</span>
          : !view.settled && view.chest.length > 0
              ? (
                  <span className="flex flex-wrap gap-x-2 text-sm text-muted">
                    {'On the score now, your chest at full time: '}
                    {view.chest.map(reward => <RewardText key={`${reward.kind}-${reward.amount}`} reward={reward} />)}
                  </span>
                )
              : null}
    </section>
  )
}
