import type { QualityTier } from '@ld/game'
import type { DockedSheetHeight } from '@ld/mobile-ui'
import type { EconomyState, Race } from '@ld/skirting-board-gp-core'
import type { CelebrationContent } from '@/features/house/Celebration'
import type { Reward } from '@/features/tour/Arrival'
import type { HouseContext } from '@/lib/house-context'
import type { QualitySetting } from '@/lib/prefs'
import type { RaceStage, Spot } from '@/lib/race'
import { DockedSheet, MobileShell, SaveProblem } from '@ld/mobile-ui'
import { useAppState, useBackButton } from '@ld/native/react'
import { useElementHeight, useReducedEffects } from '@ld/react-utils'
import { currentTrack, findRace, houseOfRace, houseWon, lookOf, nextTrack, placeFor, placeOf, roomWon, rulesFor, yearsWon } from '@ld/skirting-board-gp-core'
import { LoadingState, useToast } from '@ld/ui'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Outlet, useMatches, useNavigate } from 'react-router'
import { BuildPanel } from '@/features/house/BuildPanel'
import { Celebration } from '@/features/house/Celebration'
import { Hud } from '@/features/house/Hud'
import { MoveOnDialog } from '@/features/house/MoveOn'
import { ReturnSummary } from '@/features/house/ReturnSummary'
import { TapSurface } from '@/features/house/TapSurface'
import { RaceView } from '@/features/race/RaceView'
import { RaceHud, RacePanel, StartLights } from '@/features/raceday/RacePanel'
import { ResultPanel } from '@/features/raceday/ResultPanel'
import { useRaceDay } from '@/features/raceday/use-race-day'
import { SeasonEnd } from '@/features/season/SeasonEnd'
import { Arrival } from '@/features/tour/Arrival'
import { YearEnd } from '@/features/tour/YearEnd'
import { raceLabel } from '@/lib/career/tour-words'
import { game } from '@/lib/game/game'
import { useGame } from '@/lib/game/use-game'
import { prefs as devicePrefs, startingTier } from '@/lib/prefs'
import { inkOf, PALETTE } from '@/lib/race'

const SAVE_WORDS = {
  future: 'This house was saved by a newer version of Skirting Board GP. Update the app to carry on. Your progress is kept until then.',
  corrupt: 'Both copies of your house on this phone are damaged. You can start a new house.',
  startAgain: 'Start a new house',
}

/** A panel over the running game: the season's end, a year's end on tour, or the house the team has just reached. */
type Panel = { kind: 'season' } | { kind: 'year', year: number } | { kind: 'arrival', reward: Reward }

/** What comes after the circuit in use, to be drawn ahead of time: a planned race, the next room, or the next house. */
function spotAfter(economy: EconomyState, planned: Race | null): Spot | null {
  const { house, balance } = placeOf(economy)
  if (planned)
    return { layout: planned.layout, ink: inkOf(houseOfRace(planned.id)) }
  const next = nextTrack(economy, balance)
  if (next)
    return { layout: next.id, ink: inkOf(house) }
  return houseWon(economy) ? { layout: placeFor(house + 1).balance.tracks[0]!.id, ink: inkOf(house + 1) } : null
}

/**
 * The whole game on one screen: coins on top, the race to tap in the middle, and what they buy underneath. On race day
 * the lap and the four cars take the places of the coins and the upgrades, and the same track is tapped.
 */
export function HouseScreen() {
  const view = useGame()
  const prefs = devicePrefs.use()
  const reduced = useReducedEffects(prefs.motion)
  const { isActive, onPause, onResume } = useAppState()
  const navigate = useNavigate()
  const toast = useToast()
  const matches = useMatches()
  const [stage, setStage] = useState<RaceStage | null>(null)
  const [sheetHeight, setSheetHeight] = useState<DockedSheetHeight>('tall')
  // `auto` drops to fewer frames a second when the phone misses them; a chosen setting resets it.
  const [stepped, setStepped] = useState<{ from: QualitySetting, tier: QualityTier } | null>(null)
  const [celebration, setCelebration] = useState<CelebrationContent & { serial: number } | null>(null)
  const [hudRef, hudHeight] = useElementHeight<HTMLDivElement>()
  const [panelRef, panelHeight] = useElementHeight<HTMLDivElement>()

  const { run, scene, result, start, leave, dismiss } = useRaceDay(isActive)
  const [panel, setPanel] = useState<Panel | null>(null)
  // The house the player has asked to leave, while they are asked if they are sure.
  const [leaving, setLeaving] = useState<number | null>(null)

  const { status, save, rates, settledAt, fellBack } = view
  const { economy } = save
  const place = placeOf(economy)
  const { house, balance } = place

  const match = matches.at(-1)
  const planned = findRace(place.career, match?.params.raceId ?? '') ?? null
  const named = (match?.handle as { title?: string } | undefined)?.title
  const title = planned ? raceLabel(planned) : named === 'Season' && house > 0 ? 'Tour' : named
  const tier = stepped && stepped.from === prefs.quality ? stepped.tier : startingTier(prefs.quality)
  const closeSheet = useCallback(() => void navigate('/', { replace: true }), [navigate])
  const celebrate = useCallback((content: CelebrationContent) => setCelebration(last => ({ ...content, serial: (last?.serial ?? 0) + 1 })), [])

  useEffect(() => {
    void game.boot()
    const stopPause = onPause(() => void game.pause())
    const stopResume = onResume(() => void game.resume())
    return () => {
      stopPause()
      stopResume()
    }
  }, [onPause, onResume])

  // The end of the season and of each year comes up by itself once, after the result that brought it and however that was
  // closed; the sheet behind the trophy shows them again.
  const story = (): Panel | null => {
    if (status === 'ready' && !save.seasonSeen && roomWon(economy, 'cup'))
      return { kind: 'season' }
    return status === 'ready' && save.yearsSeen < yearsWon(economy) ? { kind: 'year', year: save.yearsSeen + 1 } : null
  }
  const shown: Panel | null = run || result || title ? null : panel ?? story()
  const closePanel = () => {
    if (shown?.kind === 'season')
      game.markSeasonSeen()
    if (shown?.kind === 'year')
      game.markYearSeen(shown.year)
    setPanel(null)
  }

  // Back closes what is in front, one thing at a time, then the app goes to the background.
  useBackButton({
    onBack: () => void navigate(-1),
    onExit: () => {
      if (leaving !== null)
        setLeaving(null)
      else if (title)
        closeSheet()
      else if (run)
        leave()
      else if (result)
        dismiss()
      else if (shown)
        closePanel()
      else
        return false
    },
  })

  useEffect(() => {
    if (fellBack)
      toast.push('Your last save could not be read, so the one before it was loaded.', 'error')
  }, [fellBack, toast])

  const { phase, turbo } = economy
  const { speed } = rulesFor(economy, balance).turbo
  const field = useMemo(() => ({
    phases: phase,
    rates,
    lapWork: balance.lapWork,
    at: settledAt,
    turbo: { speed, leftMs: turbo.leftMs },
  }), [phase, rates, balance.lapWork, settledAt, speed, turbo.leftMs])
  const layout = currentTrack(economy, balance).id
  const spot = useMemo((): Spot => ({ layout, ink: inkOf(house) }), [layout, house])
  const after = spotAfter(economy, planned)
  const [nextLayout, nextInk] = [after?.layout ?? null, after?.ink ?? 0]
  const nextSpot = useMemo((): Spot | null => nextLayout && { layout: nextLayout, ink: nextInk }, [nextLayout, nextInk])
  const insets = useMemo(() => ({ top: hudHeight, bottom: panelHeight }), [hudHeight, panelHeight])
  const { paint, body } = lookOf(economy)
  const look = useMemo(() => ({ colour: PALETTE.paints[paint], body }), [paint, body])
  const context: HouseContext = useMemo(() => ({
    stage,
    startRace: (race, plan) => {
      closeSheet()
      // Or it would play again when the race is over.
      setCelebration(null)
      start(race, plan)
    },
    showSeason: () => {
      closeSheet()
      setPanel({ kind: 'season' })
    },
    showYear: (year) => {
      closeSheet()
      setPanel({ kind: 'year', year })
    },
  }), [stage, start, closeSheet])

  if (status === 'future' || status === 'corrupt') {
    return (
      <MobileShell column background="bg-base-100">
        <SaveProblem kind={status} words={SAVE_WORDS} buttonClassName="sb-clip" onStartAgain={() => void game.reset()} />
      </MobileShell>
    )
  }

  return (
    <MobileShell column background="bg-base-100" insetBottom={false}>
      <div className="relative flex min-h-0 flex-1 flex-col">
        {status === 'loading'
          ? <LoadingState message="Opening the house" inline />
          : (
              <>
                <RaceView
                  spot={spot}
                  nextSpot={nextSpot}
                  soon={planned !== null}
                  field={field}
                  look={look}
                  race={scene}
                  tier={tier}
                  reducedMotion={reduced}
                  insets={insets}
                  active={isActive}
                  onStepDown={next => setStepped({ from: prefs.quality, tier: next })}
                  onStage={setStage}
                />
                {turbo.leftMs > 0 && !run ? <div className="sb-boost pointer-events-none absolute inset-0" aria-hidden="true" /> : null}
                <TapSurface view={view} run={run} stage={stage} insets={insets} reducedMotion={reduced} onCelebrate={celebrate} />
                <div ref={hudRef} className="pointer-events-none relative z-10">
                  <div className={run ? 'invisible' : undefined}><Hud economy={economy} /></div>
                  {run ? <div className="absolute inset-0"><RaceHud run={run} /></div> : null}
                </div>
                {run ? <StartLights run={run} top={hudHeight + 12} /> : <Celebration content={celebration} top={hudHeight + 12} />}
                <div className="pointer-events-none flex-1" />
                <div ref={panelRef} className="relative z-10">
                  {/* Kept in its place, unseen: the race panel is exactly as tall, so the track never moves. */}
                  <div className={run ? 'invisible' : undefined}><BuildPanel economy={economy} onCelebrate={celebrate} onMoveOn={setLeaving} /></div>
                  {run ? <div className="absolute inset-0"><RacePanel run={run} onLeave={leave} /></div> : null}
                </div>
                {title
                  ? (
                      <div className="absolute inset-0 z-20 flex flex-col justify-end">
                        <DockedSheet title={title} height={sheetHeight} onHeightChange={setSheetHeight} onClose={closeSheet}>
                          <Outlet context={context} />
                        </DockedSheet>
                      </div>
                    )
                  : null}
                {result
                  ? (
                      <ResultPanel
                        result={result}
                        onContinue={dismiss}
                        onAgain={() => {
                          dismiss()
                          void navigate(`/race/${result.outcome.race}`, { replace: true })
                        }}
                      />
                    )
                  : null}
                {shown?.kind === 'season' ? <SeasonEnd economy={economy} onClose={closePanel} /> : null}
                {shown?.kind === 'year' ? <YearEnd economy={economy} year={shown.year} onClose={closePanel} /> : null}
                {shown?.kind === 'arrival' ? <Arrival economy={economy} reward={shown.reward} onClose={closePanel} /> : null}
                <MoveOnDialog economy={economy} from={leaving} onClose={() => setLeaving(null)} onMoved={reward => setPanel({ kind: 'arrival', reward })} />
                {save.pendingSummary && !run && !result && !shown ? <ReturnSummary summary={save.pendingSummary} onDismiss={() => game.dismissSummary()} /> : null}
              </>
            )}
      </div>
    </MobileShell>
  )
}
