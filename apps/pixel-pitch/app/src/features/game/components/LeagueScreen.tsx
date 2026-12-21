import type { GameConfig, GameResponse } from '@ld/pixel-pitch-core'
import { BottomSheet } from '@ld/mobile-ui'
import { cupView, grandTitles, kickoffIsFree, leagueName, leagueTable, promotionEta, promotionGate, upcomingFixtures } from '@ld/pixel-pitch-core'
import { formatNumber, formatPercent } from '@ld/utils/number/format-number'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ICONS, PixelIcon } from '@/components/layout/GameChrome'
import { coinBonusPercent, trophyWords } from '../lib/league-names'
import { useServerNow } from '../lib/server-clock'
import { useFixtures, useGameConfig } from '../queries/use-game'
import { Countdown } from './Countdown'
import { CupsTab } from './league/CupsTab'
import { LadderStrip } from './league/LadderStrip'
import { LeagueHelp } from './league/LeagueHelp'
import { LeagueTableView } from './league/LeagueTableView'
import { RewardText } from './RewardText'
import { RivalShield } from './RivalShield'
import { SubTabs } from './SubTabs'

const RESULT_STYLE = {
  win: 'bg-success text-success-content',
  draw: 'bg-warning text-warning-content',
  loss: 'bg-error text-error-content',
} as const
const RESULT_WORD = { win: 'won', draw: 'drawn', loss: 'lost' } as const

const kickoff = (at: number) => new Date(at).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })
/** "about 8 days", "about a day", "under a day". */
function days(value: number) {
  if (value < 1)
    return 'under a day'
  const whole = Math.round(value)
  return whole === 1 ? 'about a day' : `about ${whole} days`
}

const day = (at: number) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const longDay = (at: number) => new Date(at).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

type Trophy = GameResponse['club']['state']['trophies'][number]
const trophyIcon = (trophy: Trophy, config: GameConfig) => (trophy.cup ? '◆' : grandTitles(trophy.tier, config) > 0 ? '★' : trophy.champion ? '♛' : '▲')

/** One trophy, close up: what it was for and when. */
function TrophyDetail({ trophy, config }: { trophy: Trophy, config: GameConfig }) {
  const what = trophy.cup
    ? `Won the cup in ${leagueName(trophy.tier, config)}.`
    : grandTitles(trophy.tier, config) > 0
      ? 'Champions of the Grand League: a title that counts towards the stars over your crest.'
      : trophy.champion
        ? `Top of ${leagueName(trophy.tier - 1, config)}, and up to ${leagueName(trophy.tier, config)}.`
        : `Up to ${leagueName(trophy.tier, config)}.`
  return (
    <div className="flex flex-col items-center gap-2 pb-2 text-center">
      <span className={`text-6xl ${trophy.champion || trophy.cup ? 'text-warning' : 'text-primary'}`} aria-hidden="true">{trophyIcon(trophy, config)}</span>
      <span>{what}</span>
      <span className="text-sm text-muted">{trophy.at > 0 ? `Won on ${longDay(trophy.at)}` : 'Won before trophies had dates'}</span>
    </div>
  )
}

const TABS = [
  { value: 'fixtures', label: 'Fixtures' },
  { value: 'table', label: 'Table' },
  { value: 'cups', label: 'Cups' },
  { value: 'trophies', label: 'Trophies' },
] as const
type LeagueTabValue = (typeof TABS)[number]['value']

/**
 * The league: tabs first, where they are seen (as on the Crew side), for the next matches and results, the table (a
 * real race: the rivals play each other too), the cups and the trophy cabinet (`?tab=`). Under Fixtures and Table,
 * where the club is on the ladder and how far to go. Cups has a dot while today's tie waits, the reason for the League
 * tab's badge. The info button explains the rules from the live numbers.
 */
export function LeagueScreen({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const fixtures = useFixtures(20)
  const [helpOpen, setHelpOpen] = useState(false)
  const [trophy, setTrophy] = useState<Trophy | null>(null)
  const [search, setSearch] = useSearchParams()
  const tab: LeagueTabValue = TABS.find(entry => entry.value === search.get('tab'))?.value ?? 'fixtures'
  const choose = (value: LeagueTabValue) => setSearch((current) => {
    const next = new URLSearchParams(current)
    next.set('tab', value)
    return next
  }, { replace: true })
  const { league } = game.club.state
  const rows = leagueTable({ league, clubName: game.club.name, config })
  const target = promotionGate(league.tier, config)
  const left = Math.max(0, target - league.points)
  const blocks = 10
  const filled = Math.min(blocks, Math.floor((league.points / target) * blocks))
  const next = upcomingFixtures(league, config, 5)
  const eta = promotionEta({ league, fixtures: fixtures.data ?? [], config })
  const now = useServerNow(game)
  const tieWaiting = Boolean(cupView(game.club.state, now, config).today)
  const tabs = TABS.map(entry => (entry.value === 'cups' ? { ...entry, waiting: tieWaiting } : entry))
  const showPromotion = tab === 'fixtures' || tab === 'table'

  return (
    <div className="flex flex-col gap-3">
      <SubTabs tabs={tabs} value={tab} onChange={choose} label="League" />

      {showPromotion
        ? (
            <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Promotion">
              <div className="flex items-center justify-between gap-2">
                <span className="pp-label">{`${leagueName(league.tier, config)} · promotion`}</span>
                <button type="button" className="flex h-11 w-11 shrink-0 items-center justify-center bg-raised text-muted" aria-label="How the league works" onClick={() => setHelpOpen(true)}>
                  <PixelIcon d={ICONS.info.d} viewBox={ICONS.info.viewBox} size={20} />
                </button>
              </div>
              <LadderStrip tier={league.tier} config={config} />
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold text-primary tabular-nums">{`${left} pts to go`}</span>
                <span className="text-muted tabular-nums">{`${league.points} / ${target}`}</span>
              </div>
              {eta
                ? (
                    <span className="text-sm">
                      {`About ${eta.matches} ${eta.matches === 1 ? 'match' : 'matches'}, ${kickoffIsFree(game.club.state, config) ? 'kicked off when you like' : days(eta.days)}, `}
                      <span className="text-muted">{eta.fromForm ? `at your form: ${formatNumber(eta.perMatch, { decimals: 1 })} pts a match` : `at ${formatNumber(eta.perMatch, { decimals: 1 })} pts a match`}</span>
                    </span>
                  )
                : null}
              <div className="grid grid-cols-10 gap-1" role="progressbar" aria-label="Points to promotion" aria-valuenow={league.points} aria-valuemin={0} aria-valuemax={target}>
                {Array.from({ length: blocks }, (_, block) => (
                  <span key={block} className={`h-3 ${block < filled ? 'bg-primary' : 'bg-base-200 shadow-[inset_0_0_0_1px_var(--color-slate)]'}`} />
                ))}
              </div>
              <span className="flex flex-wrap items-center gap-x-2 text-sm">
                <span className="text-muted">Going up pays</span>
                {config.league.promotionRewards.map(reward => <RewardText key={`${reward.kind}-${reward.amount}`} reward={reward} />)}
                <span className="text-muted">· as champions, also</span>
                {config.league.titleRewards.map(reward => <RewardText key={`t-${reward.kind}-${reward.amount}`} reward={reward} />)}
              </span>
            </section>
          )
        : null}

      {tab === 'table' ? <LeagueTableView rows={rows} /> : null}

      {tab === 'cups'
        ? (
            <CupsTab game={game} />
          )
        : null}

      {tab === 'fixtures'
        ? (
            <>
              <section className="flex flex-col gap-1.5" aria-label="Next matches">
                <div className="flex items-center justify-between">
                  <span className="pp-label">Next matches</span>
                  <Link to="/squad" className="btn btn-primary btn-sm min-h-11 px-4">Set lineup</Link>
                </div>
                <ul className="flex flex-col gap-1">
                  {next.map((fixture, order) => (
                    <li key={fixture.no}>
                      <Link to={`/league/team/${fixture.rival.index}`} className={`flex min-h-12 items-center gap-2.5 bg-base-100 px-3 ${order === 0 ? 'shadow-[inset_0_0_0_3px_var(--color-primary)]' : 'shadow-[inset_0_0_0_2px_var(--color-slate)]'}`}>
                        <RivalShield index={fixture.rival.index} size={18} />
                        <span className="min-w-0 flex-1 truncate">{`v ${fixture.rival.name}`}</span>
                        <span className="text-sm tabular-nums">{`rated ${fixture.rival.rating}`}</span>
                        <span className="w-24 text-right text-sm text-muted tabular-nums">
                          {order === 0 ? <Countdown to={fixture.kickoffAt} now={now} /> : kickoff(fixture.kickoffAt)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="flex flex-col gap-2" aria-label="Results">
                <div className="flex items-center justify-between">
                  <span className="pp-label">Results</span>
                  {config.matchday.switches.history ? <Link to="/history" className="btn btn-outline btn-sm min-h-11 px-4">All your matches</Link> : null}
                </div>
                {fixtures.data?.length
                  ? (
                      <ul className="flex flex-col gap-1.5">
                        {fixtures.data.map(fixture => (
                          <li key={fixture.no}>
                            <Link to={`/match/${fixture.no}`} className="flex min-h-12 items-center gap-2.5 bg-base-100 px-3 shadow-[inset_0_0_0_2px_var(--color-slate)]">
                              <span className="flex min-w-0 flex-1 flex-col leading-tight">
                                <span className="truncate">{`v ${fixture.rival.name}`}</span>
                                <span className="text-xs text-muted">{`${fixture.no < 0 ? 'Friendly' : leagueName(fixture.tier, config)} · ${day(fixture.kickoffAt)}`}</span>
                              </span>
                              <span className="font-bold tabular-nums">{`${fixture.goalsFor}–${fixture.goalsAgainst}`}</span>
                              <span className={`w-7 text-center font-bold ${RESULT_STYLE[fixture.result]}`} aria-hidden="true">{fixture.result[0].toUpperCase()}</span>
                              <span className="sr-only">{`, ${RESULT_WORD[fixture.result]}`}</span>
                              <span className="text-muted" aria-hidden="true">›</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )
                  : <span className="text-muted">{fixtures.isPending ? 'Loading results…' : 'No league matches yet. The first kicks off soon.'}</span>}
              </section>
            </>
          )
        : null}

      {tab === 'trophies'
        ? (
            <section className="flex flex-col gap-2" aria-label="Trophy cabinet">
              <span className="pp-label">Trophy cabinet</span>
              {game.club.state.badges.includes('challenge-podium')
                ? (
                    <span className="flex min-h-11 items-center gap-2.5 bg-raised px-3 shadow-[inset_0_0_0_2px_var(--color-warning)]">
                      <span className="text-warning" aria-hidden="true">◆</span>
                      <span className="flex-1">Daily challenge podium: top 3 in a week</span>
                    </span>
                  )
                : null}
              {game.club.state.trophies.length > 0
                ? (
                    <ul className="flex flex-col gap-1.5">
                      {[...game.club.state.trophies].reverse().map(entry => (
                        <li key={`${entry.tier}-${entry.at}-${entry.cup ?? ''}`}>
                          <button type="button" className={`flex min-h-11 w-full items-center gap-2.5 px-3 text-left ${entry.champion ? 'bg-raised shadow-[inset_0_0_0_2px_var(--color-warning)]' : 'bg-base-100 shadow-[inset_0_0_0_2px_var(--color-slate)]'}`} onClick={() => setTrophy(entry)}>
                            <span className="text-warning" aria-hidden="true">{trophyIcon(entry, config)}</span>
                            <span className="min-w-0 flex-1">{trophyWords(entry.tier, config, entry.champion, entry.cup)}</span>
                            {entry.at > 0 ? <span className="text-sm text-muted">{day(entry.at)}</span> : null}
                            <span className="text-muted" aria-hidden="true">›</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )
                : <span className="text-muted">Win promotion or a cup to put your first trophy here.</span>}
              {coinBonusPercent(league.tier, config) > 0
                ? <span className="text-sm text-success">{`Climbing bonus: +${coinBonusPercent(league.tier, config)}% coins from matches and the stadium, for every league past ${leagueName(5, config)}.`}</span>
                : <span className="text-sm text-muted">{`From ${leagueName(6, config)} up, every league adds ${formatPercent(config.prestige.coinBonusPerTier, { signed: true })} coins for good. Each Grand League title adds a star to your crest. Nothing you have collected is ever reset.`}</span>}
            </section>
          )
        : null}

      <BottomSheet open={trophy !== null} title={trophy ? trophyWords(trophy.tier, config, trophy.champion, trophy.cup) : ''} onClose={() => setTrophy(null)}>
        {trophy ? <TrophyDetail trophy={trophy} config={config} /> : null}
      </BottomSheet>
      <BottomSheet open={helpOpen} title="How the league works" onClose={() => setHelpOpen(false)}>
        <LeagueHelp tier={league.tier} config={config} />
      </BottomSheet>
    </div>
  )
}
