import type { QualityTier } from '@ld/game'
import type { DockedSheetHeight } from '@ld/mobile-ui'
import type { CelebrationContent } from '@/features/house/Celebration'
import type { HouseContext } from '@/lib/house-context'
import type { QualitySetting } from '@/lib/prefs'
import type { RaceStage } from '@/lib/race'
import { DockedSheet, MobileShell } from '@ld/mobile-ui'
import { useAppState, useBackButton } from '@ld/native/react'
import { useReducedEffects } from '@ld/react-utils'
import { currentTrack } from '@ld/skirting-board-gp-core'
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
import { BALANCE, game } from '@/lib/game/game'
import { useGame } from '@/lib/game/use-game'
import { startingTier, usePrefs } from '@/lib/prefs'
import { useHeight } from '@/lib/use-height'

/** The whole game on one screen: coins on top, the race to tap in the middle, and what they buy underneath. */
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

  const sheet = matches.at(-1)?.handle as { title?: string } | undefined
  const sheetOpen = Boolean(sheet?.title)
  const tier = stepped && stepped.from === prefs.quality ? stepped.tier : startingTier(prefs.quality)
  const closeSheet = () => void navigate('/', { replace: true })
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

  // Back closes the sheet, then the app goes to the background.
  useBackButton({
    onBack: () => void navigate(-1),
    onExit: () => {
      if (!sheetOpen)
        return false
      closeSheet()
    },
  })

  const { status, save, rates, settledAt, fellBack } = view
  const { economy } = save
  useEffect(() => {
    if (fellBack)
      toast.push('Your last save could not be read, so the one before it was loaded.', 'error')
  }, [fellBack, toast])

  const { phase, turbo } = economy
  const field = useMemo(() => ({
    phases: phase,
    rates,
    lapWork: BALANCE.lapWork,
    at: settledAt,
    turbo: { speed: BALANCE.turbo.speed, leftMs: turbo.leftMs },
  }), [phase, rates, settledAt, turbo.leftMs])
  const insets = useMemo(() => ({ top: hudHeight, bottom: panelHeight }), [hudHeight, panelHeight])
  const context: HouseContext = useMemo(() => ({ stage }), [stage])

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
                  nextLayout={BALANCE.tracks[economy.track + 1]?.id ?? null}
                  field={field}
                  tier={tier}
                  reducedMotion={reduced}
                  insets={insets}
                  active={isActive}
                  onStepDown={next => setStepped({ from: prefs.quality, tier: next })}
                  onStage={setStage}
                />
                {turbo.leftMs > 0 ? <div className="sb-boost pointer-events-none absolute inset-0" aria-hidden="true" /> : null}
                <TapSurface view={view} stage={stage} insets={insets} reducedMotion={reduced} onCelebrate={celebrate} />
                <div ref={hudRef} className="pointer-events-none relative z-10">
                  <Hud economy={economy} />
                </div>
                <Celebration content={celebration} top={hudHeight + 12} />
                <div className="pointer-events-none flex-1" />
                <div ref={panelRef} className="relative z-10">
                  <BuildPanel economy={economy} onCelebrate={celebrate} />
                </div>
                {sheetOpen
                  ? (
                      <div className="absolute inset-0 z-20 flex flex-col justify-end">
                        <DockedSheet title={sheet!.title!} height={sheetHeight} onHeightChange={setSheetHeight} onClose={closeSheet}>
                          <Outlet context={context} />
                        </DockedSheet>
                      </div>
                    )
                  : null}
                {save.pendingSummary ? <ReturnSummary summary={save.pendingSummary} onDismiss={() => game.dismissSummary()} /> : null}
              </>
            )}
      </div>
    </MobileShell>
  )
}
