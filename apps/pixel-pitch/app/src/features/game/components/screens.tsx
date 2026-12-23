import type { Chance, FixtureResult, GameConfig, GameResponse, RequestKind } from '@ld/pixel-pitch-core'
import type { ReactNode } from 'react'
import { BottomActions, ScreenDialog } from '@ld/mobile-ui'
import { DEBUT_NO, fixtureReportId, kickoffPrice, leagueName, REQUEST_KINDS } from '@ld/pixel-pitch-core'
import { EmptyState, LoadingState } from '@ld/ui'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { telemetry } from '@/lib/telemetry/telemetry'
import { isCabinet } from '../lib/cabinets'
import { kitOf } from '../lib/club'
import { canKickOff, friendliesLeft } from '../lib/kickoff'
import { useServerMinute } from '../lib/server-clock'
import { markWatched, wasWatched } from '../lib/watched'
import { useClub, useFixtures, useGameConfig } from '../queries/use-game'
import { useMatchReport } from '../queries/use-reports'
import { AcademyScreen } from './AcademyScreen'
import { AlbumScreen } from './AlbumScreen'
import { ArcadePlay } from './ArcadePlay'
import { ArcadeScreen } from './ArcadeScreen'
import { ClubHub } from './ClubHub'
import { ClubLookScreen } from './ClubLookScreen'
import { leagueContext } from './full-time/context'
import { FullTimeCard } from './full-time/FullTimeCard'
import { GoalsScreen } from './GoalsScreen'
import { KickoffSheet } from './KickoffSheet'
import { LeagueScreen } from './LeagueScreen'
import { LiveMoment } from './LiveMoment'
import { MatchTextReplay } from './MatchTextReplay'
import { NextSteps } from './NextSteps'
import { PlayerRequests } from './packs/PlayerRequests'
import { TransferList } from './packs/TransferList'
import { PacksScreen } from './PacksScreen'
import { PassScreen } from './PassScreen'
import { ResultPanel } from './ResultPanel'
import { ShopScreen } from './ShopScreen'
import { SigningScreen } from './SigningScreen'
import { Crest } from './sprites'
import { SquadScreen } from './SquadScreen'
import { StadiumScreen } from './StadiumScreen'

/** The game screens run inside `ClubGate`, so the club is there (from the cache at least). */
function WithClub({ children }: { children: (game: GameResponse) => ReactNode }) {
  const club = useClub()
  return club.data ? children(club.data) : <LoadingState message="Opening the clubhouse…" />
}

export function ClubTab() {
  return <WithClub>{game => <ClubHub game={game} />}</WithClub>
}

export function GoalsTab() {
  return <WithClub>{game => <GoalsScreen game={game} />}</WithClub>
}

export function PassTab() {
  return <WithClub>{game => <PassScreen game={game} />}</WithClub>
}

export function ShopView() {
  const [search] = useSearchParams()
  return <WithClub>{game => <ShopScreen game={game} from={search.get('from') ?? 'direct'} />}</WithClub>
}

export function StadiumView() {
  return <WithClub>{game => <StadiumScreen game={game} />}</WithClub>
}

export function ClubLookView() {
  const [search] = useSearchParams()
  return <WithClub>{game => <ClubLookScreen game={game} kit={search.get('kit') ?? undefined} />}</WithClub>
}

export function TransfersView() {
  const [search] = useSearchParams()
  const kind = search.get('request')
  const target = search.get('target')
  const initial = kind && target && (REQUEST_KINDS as readonly string[]).includes(kind) ? { kind: kind as RequestKind, target } : undefined
  return (
    <WithClub>
      {game => (
        <div className="flex flex-col gap-3">
          {!initial && <TransferList game={game} busy={game.club.state.pendingPack !== null} />}
          <PlayerRequests game={game} busy={game.club.state.pendingPack !== null} initial={initial} />
          {initial && <TransferList game={game} busy={game.club.state.pendingPack !== null} />}
        </div>
      )}
    </WithClub>
  )
}

export function SigningView() {
  return <WithClub>{game => <SigningScreen game={game} />}</WithClub>
}

export function AcademyView() {
  return <WithClub>{game => <AcademyScreen game={game} />}</WithClub>
}

export function AlbumTab() {
  return <WithClub>{game => <AlbumScreen game={game} />}</WithClub>
}

export function ArcadeTab() {
  return <WithClub>{game => <ArcadeScreen game={game} />}</WithClub>
}

export function ArcadeCabinetView() {
  const { cabinet } = useParams()
  return <WithClub>{game => (isCabinet(cabinet) ? <ArcadePlay game={game} cabinet={cabinet} /> : <EmptyState title="No such cabinet" />)}</WithClub>
}

export function PacksTab() {
  return <WithClub>{game => <PacksScreen game={game} />}</WithClub>
}

export function SquadTab() {
  return <WithClub>{game => <SquadScreen game={game} />}</WithClub>
}

export function LeagueTab() {
  return <WithClub>{game => <LeagueScreen game={game} />}</WithClub>
}

/** What kind of match this was, above the score. */
function matchLabel(fixture: FixtureResult, config: GameConfig) {
  return fixture.no < 0 ? 'Friendly · no league points' : `${leagueName(fixture.tier, config)} · Match ${fixture.no + 1}`
}

/** Before the club's very first match: what a match is here, and a clear button to start it. */
function FirstMatchIntro({ fixture, clubName, onStart }: { fixture: FixtureResult, clubName: string, onStart: () => void }) {
  const config = useGameConfig()
  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-2 border-2 border-primary bg-base-100 p-4">
        <span className="font-display text-xs text-primary">Your first match</span>
        <span className="text-xl">{`${clubName} v ${fixture.rival.name}`}</span>
        <span className="text-lg">{`A friendly: five-a-side, ${config.match.minutes} minutes, your starters picked and ready.`}</span>
        <span className="text-lg text-accent">Watch, and be ready: a big moment is coming your way.</span>
      </section>
      <BottomActions>
        <button type="button" className="btn btn-primary min-h-12 w-full font-display text-xs" onClick={onStart}>Kick off</button>
      </BottomActions>
    </div>
  )
}

export function MatchView() {
  const config = useGameConfig()
  const { no } = useParams()
  const [search] = useSearchParams()
  const navigate = useNavigate()
  const club = useClub()
  const fixtures = useFixtures(60)
  // A scored live moment changes the match: its answer is shown at once, before the list is fetched again.
  const [changed, setChanged] = useState<FixtureResult | null>(null)
  const fixture = (changed && String(changed.no) === no ? changed : null)
    ?? fixtures.data?.find(entry => String(entry.no) === no)
    ?? club.data?.fixtures.find(entry => String(entry.no) === no)
  const debut = Boolean(search.get('debut'))
  const [started, setStarted] = useState(!debut)
  // Twice as fast, for a player who wants the gist. For this match only.
  const [speed, setSpeed] = useState(1)
  // A match seen to the end before opens on its result: tapping an old result should not play it all again.
  const [ended, setEnded] = useState<string | null>(null)
  const end = useCallback(() => {
    if (!fixture)
      return
    markWatched(fixture)
    setEnded(`${fixture.no}:${fixture.kickoffAt}`)
  }, [fixture])
  // The live moment for this match, if the player was there for it: kept here once the report reaches it, since
  // starting it takes it out of the club's state.
  const state = club.data?.club.state
  const offered = useMemo<Chance | null>(() => {
    if (!state || !fixture)
      return null
    if (state.live?.fixtureNo === fixture.no)
      return state.live
    return state.ticket?.kind === 'chance' && state.ticket.chance?.live && state.ticket.chance.fixtureNo === fixture.no ? state.ticket.chance : null
  }, [state, fixture])
  const [moment, setMoment] = useState<Chance | null>(null)
  const [momentDone, setMomentDone] = useState(false)
  const [holding, setHolding] = useState(false)
  // Opened from the home card's "Take your live moment": straight to the moment, not the whole match from kick-off.
  const [jump, setJump] = useState(() => search.get('moment') === '1')
  const [checking, setChecking] = useState<'league' | 'friendly' | null>(null)
  const serverNow = useServerMinute(club.data)
  const hold = useCallback(() => {
    setHolding(true)
    setMoment(current => current ?? offered)
  }, [offered])
  useEffect(() => {
    if (no !== undefined)
      telemetry.track('match_viewed', { no: Number(no) })
  }, [no])
  // Full time reads the saved report: asked for as soon as the match is open, so it is there at the whistle.
  const saved = useMatchReport(no === undefined || Number.isNaN(Number(no)) ? null : fixtureReportId(Number(no), DEBUT_NO).id)
  const context = useMemo(() => (fixture ? leagueContext(fixture, fixtures.data) : {}), [fixture, fixtures.data])

  if (!fixture)
    return fixtures.isPending ? <LoadingState message="Finding the match…" /> : <EmptyState title="Match not found" />

  const clubName = club.data?.club.name ?? 'Your club'
  const onDone = () => navigate(debut ? '/squad?first=1' : '/club', { replace: true })

  if (!started)
    return <FirstMatchIntro fixture={fixture} clubName={clubName} onStart={() => setStarted(true)} />

  const isEnded = ended === `${fixture.no}:${fixture.kickoffAt}` || (wasWatched(fixture) && !offered)
  const pending = momentDone || isEnded ? null : (moment ?? offered)

  // Straight on to the next league match, when one can be kicked off now: the run goes match after match.
  const another = !debut && fixture.no >= 0 && club.data != null && canKickOff(club.data, config, serverNow)
  const nextPrice = club.data ? kickoffPrice(club.data.club.state, config, serverNow) : null
  // Paid for with gems, it is never the main button: Continue, which is free, is.
  const paid = nextPrice !== null && !nextPrice.free
  // After a friendly, another one, while today's allow it.
  const anotherFriendly = !debut && fixture.no < 0 && club.data != null && friendliesLeft(club.data.club.state, config, serverNow) > 0

  // The saved report, once it tells the same score as the match on screen (a scored live moment revises it).
  const report = saved.data && saved.data.report.score[0] === fixture.goalsFor && saved.data.report.score[1] === fixture.goalsAgainst ? saved.data.report : null
  const crest = club.data ? <Crest crest={club.data.club.crest} kit={kitOf(club.data)} scale={2} /> : null

  return (
    <div className="flex flex-col gap-3">
      <MatchTextReplay
        report={report}
        fixture={fixture}
        clubName={clubName}
        crest={crest}
        label={matchLabel(fixture, config)}
        ended={isEnded}
        onEnd={end}
        speed={speed}
        holdAt={pending?.minute ?? null}
        jump={jump}
        onHold={hold}
        result={(
          <>
            <ResultPanel fixture={fixture} clubName={clubName} />
            {report ? <FullTimeCard report={report} favourite={saved.data?.favourite} context={context} /> : null}
            {fixture.no >= 0 ? <NextSteps /> : null}
          </>
        )}
      />
      {/* The moment over the whole screen: Take it and Let it play, and then its game, are always in view. */}
      <ScreenDialog open={Boolean(pending && holding && club.data)} title="Live moment">
        {pending && club.data
          ? (
              <LiveMoment
                game={club.data}
                chance={pending}
                clubName={clubName}
                onDone={(result) => {
                  setMoment(null)
                  setMomentDone(true)
                  setHolding(false)
                  const after = result?.changedFixtures?.find(entry => entry.no === fixture.no)
                  if (after) {
                  // Scored: the match is told again with the moment in it, from the result.
                    setChanged(after)
                    markWatched(after)
                    setEnded(`${after.no}:${after.kickoffAt}`)
                  }
                  else if (jump) {
                  // Missed on the way to full time: on to the end, as asked.
                    end()
                  }
                }}
              />
            )
          : null}
      </ScreenDialog>
      <BottomActions className="border-t-4! border-slate! bg-chrome!">
        {pending && holding
          ? <span className="block text-center text-muted">The match is waiting on you.</span>
          : isEnded
            ? (
                <div className="flex gap-2.5">
                  {another
                    ? (
                        <button type="button" className={`btn h-13 flex-1 flex-col gap-0 text-lg leading-tight ${paid ? 'btn-outline' : 'btn-primary'}`} onClick={() => setChecking('league')}>
                          <span>Next match</span>
                          {paid ? <span className="text-sm">{`${nextPrice!.gems} gems`}</span> : null}
                        </button>
                      )
                    : anotherFriendly
                      ? <button type="button" className="btn btn-primary h-13 flex-1 text-lg" onClick={() => setChecking('friendly')}>Play another</button>
                      : null}
                  <button type="button" className={`btn h-13 flex-1 text-lg ${(another && !paid) || anotherFriendly ? 'btn-outline' : 'btn-primary'}`} data-hint={debut ? undefined : 'nav:/club'} onClick={onDone}>{debut ? 'Meet your squad' : 'Continue'}</button>
                </div>
              )
            : (
                <div className="flex gap-2.5">
                  <button type="button" className="btn btn-outline h-13 w-18 text-lg" aria-pressed={speed === 2} aria-label={speed === 2 ? 'Speed: twice as fast' : 'Speed: normal'} onClick={() => setSpeed(speed === 2 ? 1 : 2)}>
                    {speed === 2 ? 'x2' : 'x1'}
                  </button>
                  <button type="button" className="btn btn-accent h-13 flex-1 text-lg" onClick={pending ? () => setJump(true) : end}>Skip to full time</button>
                </div>
              )}
      </BottomActions>
      {(another || anotherFriendly) && club.data ? <KickoffSheet game={club.data} open={checking !== null} kind={checking ?? 'league'} onClose={() => setChecking(null)} /> : null}
    </div>
  )
}
