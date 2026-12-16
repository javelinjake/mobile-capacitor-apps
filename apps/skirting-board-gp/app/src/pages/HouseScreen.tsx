import type { QualityTier } from '@ld/game'
import type { DockedSheetHeight, TabBarItem } from '@ld/mobile-ui'
import type { HouseContext } from '@/lib/house-context'
import type { QualitySetting } from '@/lib/prefs'
import type { RaceStage } from '@/lib/race'
import { BottomTabBar, DockedSheet, MobileShell, ScreenFooter } from '@ld/mobile-ui'
import { useAppState, useBackButton } from '@ld/native/react'
import { useReducedEffects } from '@ld/react-utils'
import { gateLaps } from '@ld/skirting-board-gp-core'
import { LoadingState, useToast } from '@ld/ui'
import { formatNumber } from '@ld/utils/number/format-number'
import { useEffect, useMemo, useState } from 'react'
import { Outlet, useMatches, useNavigate } from 'react-router'
import { Hud } from '@/features/house/Hud'
import { CollectionIcon, GarageIcon, MovingIcon, ResearchIcon, TrackIcon } from '@/features/house/icons'
import { PrimaryAction } from '@/features/house/PrimaryAction'
import { ReturnSummary } from '@/features/house/ReturnSummary'
import { SaveProblem } from '@/features/house/SaveProblem'
import { RaceView } from '@/features/race/RaceView'
import { currentLayout, placeholderSign } from '@/lib/game/display'
import { BALANCE, game } from '@/lib/game/game'
import { useGame } from '@/lib/game/use-game'
import { startingTier, usePrefs } from '@/lib/prefs'
import { useHeight } from '@/lib/use-height'

/** Share of the space above the tab bar the docked sheet takes at each height (as in DockedSheet). */
const SHEET_SHARE: Record<DockedSheetHeight, number> = { half: 0.48, tall: 0.82 }
/** The gate at which Moving Day opens as a preview (500 team laps in the first house). */
const MOVING_PREVIEW = BALANCE.gates.findIndex(gate => gate.id === BALANCE.moving.previewGate)

/**
 * The house: the race fills the screen, the HUD sits over the top, and the yellow button or the open sheet over the
 * bottom. Garage, Track, Moving Day and Settings are child routes drawn in the docked sheet, so the race stays live
 * behind them and Back closes them.
 */
export function HouseScreen() {
  const view = useGame()
  const prefs = usePrefs()
  const reduced = useReducedEffects(prefs.motion)
  const { isActive, onPause, onResume } = useAppState()
  const navigate = useNavigate()
  const toast = useToast()
  const matches = useMatches()
  const [follow, setFollow] = useState<number | null>(null)
  const [stage, setStage] = useState<RaceStage | null>(null)
  const [sheetHeight, setSheetHeight] = useState<DockedSheetHeight>('half')
  // `auto` drops a tier when the phone misses frames; a chosen setting resets it.
  const [stepped, setStepped] = useState<{ from: QualitySetting, tier: QualityTier } | null>(null)
  const [hudRef, hudHeight] = useHeight<HTMLDivElement>()
  const [footerRef, footerHeight] = useHeight<HTMLDivElement>()
  const [areaRef, areaHeight] = useHeight<HTMLDivElement>()

  const sheet = matches.at(-1)?.handle as { title?: string } | undefined
  const sheetOpen = Boolean(sheet?.title)
  const tier = stepped && stepped.from === prefs.quality ? stepped.tier : startingTier(prefs.quality)
  const closeSheet = () => void navigate('/', { replace: true })

  useEffect(() => {
    void game.boot()
    const stopPause = onPause(() => void game.pause())
    const stopResume = onResume(() => void game.resume())
    return () => {
      stopPause()
      stopResume()
    }
  }, [onPause, onResume])

  // Back closes one layer: the sheet, then the followed car, then the app goes to the background.
  useBackButton({
    onBack: () => void navigate(-1),
    onExit: () => {
      if (sheetOpen)
        closeSheet()
      else if (follow !== null)
        setFollow(null)
      else
        return false
    },
  })

  const { status, save, rates, settledAt, fellBack } = view
  const { economy } = save
  useEffect(() => {
    if (fellBack)
      toast.push('Your last save could not be read, so the one before it was loaded.', 'error')
  }, [fellBack, toast])
  // The first-open caption stays until the first purchase.
  const bought = economy.run.level.motor + economy.run.level.sponsor + economy.run.level.track > 0
  useEffect(() => {
    if (status === 'ready' && bought && !save.seen.includes('first-caption'))
      game.markSeen('first-caption')
  }, [status, bought, save.seen])

  const field = useMemo(() => ({ phases: economy.run.phase, rates, lapWork: BALANCE.lapWork, at: settledAt }), [economy.run.phase, rates, settledAt])
  const insets = useMemo(() => ({
    top: hudHeight,
    bottom: sheetOpen ? areaHeight * SHEET_SHARE[sheetHeight] : footerHeight,
  }), [hudHeight, sheetOpen, areaHeight, sheetHeight, footerHeight])
  const context: HouseContext = useMemo(() => ({ follow, setFollow, stage }), [follow, stage])

  const movingAt = gateLaps(economy, BALANCE, MOVING_PREVIEW)
  const tabs: TabBarItem[] = [
    { to: '/garage', label: 'Garage', icon: <GarageIcon />, activeTo: '/' },
    { to: '/track', label: 'Track', icon: <TrackIcon />, activeTo: '/' },
    { to: '/research', label: 'Research', icon: <ResearchIcon />, locked: 'Opens after your first move.' },
    { to: '/collection', label: 'Collection', icon: <CollectionIcon />, locked: 'Car bodies and paint come in a later build.' },
    {
      to: '/moving',
      label: 'Moving',
      icon: <MovingIcon />,
      activeTo: '/',
      ...(economy.run.laps < movingAt ? { locked: `Moving Day opens at ${formatNumber(movingAt)} team laps.` } : {}),
    },
  ]

  if (status === 'future' || status === 'corrupt') {
    return (
      <MobileShell column background="bg-base-100">
        <SaveProblem kind={status} />
      </MobileShell>
    )
  }

  return (
    <MobileShell column background="bg-base-100" footer={<BottomTabBar items={tabs} replace onLockedPress={item => item.locked && toast.push(item.locked)} />}>
      <div ref={areaRef} className="relative flex min-h-0 flex-1 flex-col">
        {status === 'loading'
          ? <LoadingState message="Opening the house" inline />
          : (
              <>
                <RaceView
                  layout={currentLayout(economy, BALANCE)}
                  revealLayout={view.gateWhileWatching}
                  field={field}
                  tier={tier}
                  reducedMotion={reduced}
                  insets={insets}
                  active={isActive}
                  follow={follow}
                  onFollow={setFollow}
                  sign={placeholderSign(economy, BALANCE)}
                  onStepDown={next => setStepped({ from: prefs.quality, tier: next })}
                  onStage={setStage}
                />
                <div ref={hudRef} className="pointer-events-none absolute inset-x-0 top-0 z-10">
                  <Hud view={view} follow={follow} onFollow={setFollow} />
                </div>
                <div className="flex-1" />
                {sheetOpen
                  ? (
                      <DockedSheet title={sheet!.title!} height={sheetHeight} onHeightChange={setSheetHeight} onClose={closeSheet}>
                        <Outlet context={context} />
                      </DockedSheet>
                    )
                  : (
                      <div ref={footerRef} className="relative z-10">
                        <ScreenFooter className="border-0 bg-transparent">
                          <PrimaryAction view={view} />
                        </ScreenFooter>
                      </div>
                    )}
                {save.pendingSummary ? <ReturnSummary summary={save.pendingSummary} onDismiss={() => game.dismissSummary()} /> : null}
              </>
            )}
      </div>
    </MobileShell>
  )
}
