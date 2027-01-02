import type { QualityTier } from '@ld/game'
import type { DockedSheetHeight } from '@ld/mobile-ui'
import type { Rising } from '@/features/hole/TapLayer'
import type { QualitySetting } from '@/lib/prefs'
import type { SceneState, Stage } from '@/lib/scene'
import { BALANCE, courseCount, CREW_IDS, daveAt, findIn, gearAt, hurrySpeed, isThrough, SITES, startCourse, wornShare } from '@ld/down-tools-core'
import { DockedSheet, MobileShell } from '@ld/mobile-ui'
import { useAppState, useBackButton } from '@ld/native/react'
import { useReducedEffects } from '@ld/react-utils'
import { LoadingState, useToast } from '@ld/ui'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Outlet, useMatches, useNavigate } from 'react-router'
import { HoleView } from '@/features/hole/HoleView'
import { Hud } from '@/features/hole/Hud'
import { HurryBar } from '@/features/hole/HurryBar'
import { News, Speech } from '@/features/hole/News'
import { TapLayer } from '@/features/hole/TapLayer'
import { useNews } from '@/features/hole/use-news'
import { Panel } from '@/features/panel/Panel'
import { AwayReport } from '@/features/report/AwayReport'
import { SaveProblem } from '@/features/report/SaveProblem'
import { Through } from '@/features/report/Through'
import { money } from '@/lib/game/display'
import { game } from '@/lib/game/game'
import { useGame } from '@/lib/game/use-game'
import { startingTier, usePrefs } from '@/lib/prefs'
import { playSound } from '@/lib/sounds'
import { TOOL_NAMES } from '@/lib/words/work'

/** The whole game on one screen: the hole on top, to watch and to tap, and everything there is to buy under it. */
export function HoleScreen() {
  const { status, save, fellBack } = useGame()
  const { dig } = save
  const prefs = usePrefs()
  const reduced = useReducedEffects(prefs.motion)
  const { isActive, onPause, onResume } = useAppState()
  const navigate = useNavigate()
  const toast = useToast()
  const [stage, setStage] = useState<Stage | null>(null)
  const [sheetHeight, setSheetHeight] = useState<DockedSheetHeight>('tall')
  // `auto` drops to fewer frames a second when the phone misses them; a chosen setting resets it.
  const [stepped, setStepped] = useState<{ from: QualitySetting, tier: QualityTier } | null>(null)
  const rising = useRef<Rising>(null)
  const title = (useMatches().at(-1)?.handle as { title?: string } | undefined)?.title
  const tier = stepped && stepped.from === prefs.quality ? stepped.tier : startingTier(prefs.quality)
  const closeSheet = useCallback(() => void navigate('/', { replace: true }), [navigate])

  useEffect(() => {
    void game.boot()
    const stopPause = onPause(() => void game.pause())
    const stopResume = onResume(() => void game.resume())
    return () => {
      stopPause()
      stopResume()
    }
  }, [onPause, onResume])

  const throughId = `through:${dig.holes}`
  const through = status === 'ready' && isThrough(dig, BALANCE) && !save.told.includes(throughId)
  const away = status === 'ready' && !through ? save.away : null

  // Back closes what is in front, one thing at a time, then the app goes to the background.
  useBackButton({
    onBack: () => void navigate(-1),
    onExit: () => {
      if (title)
        closeSheet()
      else if (through)
        game.markTold(throughId)
      else if (away)
        game.dismissReport()
      else
        return false
    },
  })

  useEffect(() => {
    if (fellBack)
      toast.push('Your last save could not be read, so the one before it was loaded.', 'error')
  }, [fellBack, toast])

  const { news, said, hired } = useNews({ dig, stage, rising })

  const gear = gearAt(BALANCE, dig.hurry)
  const lastGear = useRef(gear)
  useEffect(() => {
    if (gear > lastGear.current)
      playSound('faster')
    lastGear.current = gear
  }, [gear])

  const { seed, holes } = dig
  const findAt = useCallback((course: number) => findIn(BALANCE, seed, holes, course)?.id ?? null, [seed, holes])
  const scene = useMemo((): SceneState => {
    const tools = TOOL_NAMES.length
    return {
      site: SITES[dig.site]!.id,
      hole: dig.holes,
      course: dig.course,
      share: wornShare(dig, BALANCE),
      last: courseCount(dig, BALANCE),
      tool: Math.min(tools - 1, Math.floor(dig.gear.tool / BALANCE.tool.levels)),
      crew: CREW_IDS.filter(id => dig.crew[id] > 0),
      daveCourse: daveAt(BALANCE, dig.dave, startCourse(dig, BALANCE)),
      daveTool: Math.min(tools - 1, 1 + Math.floor(dig.dave / 4)),
      pace: hurrySpeed(dig, BALANCE),
      findAt,
    }
  }, [dig, findAt])

  // What has come up since the last bucket goes up with this one.
  const banked = useRef<{ hole: number, earned: number } | null>(null)
  const bucket = () => {
    const { dig: now } = game.getView().save
    const last = banked.current
    banked.current = { hole: now.holes, earned: now.earned }
    const at = stage?.where('bucket')
    if (at && last?.hole === now.holes && now.earned > last.earned)
      rising.current?.show(at, `+${money(now.earned - last.earned)}`, 'bucket')
  }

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
          ? <LoadingState message="Finding a spade" inline />
          : (
              <>
                <div className="relative min-h-0 flex-1 overflow-hidden">
                  <HoleView
                    scene={scene}
                    tier={tier}
                    reducedMotion={reduced}
                    active={isActive}
                    onStepDown={next => setStepped({ from: prefs.quality, tier: next })}
                    onStage={setStage}
                    onBucket={bucket}
                  />
                  {gear === BALANCE.hurry.gears.length - 1 ? <div className="dt-flat-out pointer-events-none absolute inset-0" aria-hidden="true" /> : null}
                  <TapLayer stage={stage} taps={dig.taps} still={reduced} rising={rising} />
                  <Speech stage={stage} said={said} />
                  <Hud dig={dig} />
                  <News item={news} />
                </div>
                <HurryBar dig={dig} />
                <Panel dig={dig} onHired={hired} />
                {title
                  ? (
                      <div className="absolute inset-0 z-20 flex flex-col justify-end">
                        <DockedSheet title={title} height={sheetHeight} onHeightChange={setSheetHeight} onClose={closeSheet}>
                          <Outlet context={{ stage }} />
                        </DockedSheet>
                      </div>
                    )
                  : null}
                {through ? <Through dig={dig} onDone={() => game.markTold(throughId)} /> : null}
                {away && !title ? <AwayReport report={away} crewed={CREW_IDS.some(id => dig.crew[id] > 0)} onDismiss={() => game.dismissReport()} /> : null}
              </>
            )}
      </div>
    </MobileShell>
  )
}
