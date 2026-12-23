import type { QualityTier } from '@ld/game'
import type { DockedSheetHeight } from '@ld/mobile-ui'
import type { CelebrationContent } from '@/features/house/Celebration'
import type { HouseContext } from '@/lib/house-context'
import type { QualitySetting } from '@/lib/prefs'
import type { RaceStage } from '@/lib/race'
import { DockedSheet, MobileShell } from '@ld/mobile-ui'
import { useAppState, useBackButton } from '@ld/native/react'
import { useReducedEffects } from '@ld/react-utils'
import { currentTrack, lookOf, nextTrack, roomWon, rulesFor } from '@ld/skirting-board-gp-core'
import { LoadingState, useToast } from '@ld/ui'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Outlet, useMatches, useNavigate } from 'react-router'
import { BuildPanel } from '@/features/house/BuildPanel'
import { Celebration } from '@/features/house/Celebration'
import { Hud } from '@/features/house/Hud'
import { ReturnSummary } from '@/features/house/ReturnSummary'
import { SaveProblem } from '@/features/house/SaveProblem'
import { TapSurface } from '@/features/house/TapSurface'
import { RaceView } from '@/features/race/RaceView'
import { RaceHud, RacePanel, StartLights } from '@/features/raceday/RacePanel'
import { ResultPanel } from '@/features/raceday/ResultPanel'
import { useRaceDay } from '@/features/raceday/use-race-day'
import { SeasonEnd } from '@/features/season/SeasonEnd'
import { RACE_LABEL } from '@/lib/career/words'
import { BALANCE, CAREER, game } from '@/lib/game/game'
import { useGame } from '@/lib/game/use-game'
import { startingTier, usePrefs } from '@/lib/prefs'
import { PALETTE } from '@/lib/race'
import { useHeight } from '@/lib/use-height'

/**
 * The whole game on one screen: coins on top, the race to tap in the middle, and what they buy underneath. On race day
 * the lap and the four cars take the places of the coins and the upgrades, and the same track is tapped.
 */
export function HouseScreen() {
  const view = useGame()
  const prefs = usePrefs()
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
  const [hudRef, hudHeight] = useHeight<HTMLDivElement>()
  const [panelRef, panelHeight] = useHeight<HTMLDivElement>()

  const { run, scene, result, start, leave, dismiss } = useRaceDay(isActive)
  const [story, setStory] = useState(false)

  const match = matches.at(-1)
  const planned = CAREER.races.find(race => race.id === match?.params.raceId) ?? null
  const title = planned ? RACE_LABEL[planned.id] : (match?.handle as { title?: string } | undefined)?.title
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

  const { status, save, rates, settledAt, fellBack } = view
  const { economy } = save
  // The end of the season comes up by itself once, after the result that brought it; Season shows it again.
  const ending = !run && !result && (story || (status === 'ready' && !save.seasonSeen && roomWon(economy, 'cup')))
  const closeEnding = () => {
    setStory(false)
    game.markSeasonSeen()
  }

  // Back closes what is in front, one thing at a time, then the app goes to the background.
  useBackButton({
    onBack: () => void navigate(-1),
    onExit: () => {
      if (title)
        closeSheet()
      else if (run)
        leave()
      else if (result)
        dismiss()
      else if (ending)
        closeEnding()
      else
        return false
    },
  })

  useEffect(() => {
    if (fellBack)
      toast.push('Your last save could not be read, so the one before it was loaded.', 'error')
  }, [fellBack, toast])

  const { phase, turbo } = economy
  const { speed } = rulesFor(economy, BALANCE).turbo
  const field = useMemo(() => ({
    phases: phase,
    rates,
    lapWork: BALANCE.lapWork,
    at: settledAt,
    turbo: { speed, leftMs: turbo.leftMs },
  }), [phase, rates, settledAt, speed, turbo.leftMs])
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
      setStory(true)
    },
  }), [stage, start, closeSheet])

  if (status === 'future' || status === 'corrupt') {
    return (
      <MobileShell column background="bg-base-100">
        <SaveProblem kind={status} />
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
                  layout={currentTrack(economy, BALANCE).id}
                  nextLayout={planned?.layout ?? nextTrack(economy, BALANCE)?.id ?? null}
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
                  <div className={run ? 'invisible' : undefined}><BuildPanel economy={economy} onCelebrate={celebrate} /></div>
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
                {ending ? <SeasonEnd economy={economy} onClose={closeEnding} /> : null}
                {save.pendingSummary && !run && !result && !ending ? <ReturnSummary summary={save.pendingSummary} onDismiss={() => game.dismissSummary()} /> : null}
              </>
            )}
      </div>
    </MobileShell>
  )
}
