import type { QualityTier } from '@ld/game'
import type { DockedSheetHeight } from '@ld/mobile-ui'
import type { FestivalView } from '@/lib/game/festival'
import type { QualitySetting } from '@/lib/prefs'
import type { FieldStage } from '@/lib/stage'
import type { ScreenContext } from '@/lib/stage-context'
import type { Shot } from '@/lib/world'
import { DockedSheet, MobileShell, SaveProblem } from '@ld/mobile-ui'
import { BANDS, DAYS } from '@ld/mudfest-core'
import { useAppState, useBackButton } from '@ld/native/react'
import { useElementHeight, useReducedEffects } from '@ld/react-utils'
import { LoadingState, useToast } from '@ld/ui'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Outlet, useMatches, useNavigate } from 'react-router'
import { BookPanel } from '@/features/booking/BookPanel'
import { BuildPanel } from '@/features/building/BuildPanel'
import { useFieldFeel } from '@/features/field/feel'
import { FieldSurface } from '@/features/field/FieldSurface'
import { FieldView } from '@/features/field/FieldView'
import { TopBar } from '@/features/field/TopBar'
import { TractorHint } from '@/features/field/TractorHint'
import { HomePanel } from '@/features/home/HomePanel'
import { LiveMeters, LivePanel } from '@/features/live/LivePanel'
import { PausedPanel } from '@/features/live/PausedPanel'
import { TroubleCard } from '@/features/live/TroubleCard'
import { EndPanel, NightPanel } from '@/features/night/NightPanel'
import { musicFor, muteSound, playMusic } from '@/lib/audio'
import { isMockBuild } from '@/lib/build'
import { festival } from '@/lib/game/game'
import { worstMud } from '@/lib/game/live'
import { useFestival } from '@/lib/game/use-festival'
import { prefs } from '@/lib/prefs'
import { DAY_NAMES, FIELD_WORDS, people } from '@/lib/words'
import { troubleSpot } from '@/lib/world'

const SAVE_WORDS = {
  future: 'This weekend was saved by a newer version of Mudfest. Update the app to carry on. Your fields and stars are kept until then.',
  corrupt: 'Both copies of your save on this phone are damaged. You can start again from Bottom Field.',
  startAgain: 'Start again',
}
const NO_THUMBS = {}

/** Where the camera goes for each part of the game. A trouble gets a close look at whatever it is about. */
function useShot({ place, weekend }: FestivalView): Shot {
  const asking = place === 'live' ? weekend?.asking ?? -1 : -1
  return useMemo((): Shot => {
    if (asking >= 0 && weekend)
      return { at: troubleSpot(weekend) }
    return place === 'live' ? 'play' : place === 'build' ? 'build' : 'show'
  }, [place, asking, weekend])
}

/** The sign over the stage, while nobody is on it. */
function signWords({ place, weekend, picks }: FestivalView): string {
  if (place === 'book' && weekend)
    return BANDS[weekend.offers[2]![picks[2]]]!.name
  if ((place === 'build' || place === 'live') && weekend?.bill.length === 3)
    return `${DAY_NAMES[weekend.day]}`
  return place === 'night' || place === 'end' ? 'Good night' : 'Mudfest'
}

/** Under the day's name: how many are coming until they are here, then the weather, then where it all was. */
function aboutWords({ place, weekend }: FestivalView): string | undefined {
  if (!weekend || place === 'build' || place === 'live')
    return undefined
  return place === 'book' ? `${people(DAYS[weekend.day].people)} coming` : FIELD_WORDS[weekend.field].name
}

/**
 * The whole game on one screen: the field behind, and whatever this part of the weekend needs in front of it. The camera
 * moves between them, and nothing is ever taken down and put up again.
 */
export function FestivalScreen() {
  const view = useFestival()
  const { motion, quality, lessRain, tired } = prefs.use()
  const still = useReducedEffects(motion)
  const { isActive, onPause, onResume } = useAppState()
  const navigate = useNavigate()
  const toast = useToast()
  const match = useMatches().at(-1)
  const [stage, setStage] = useState<FieldStage | null>(null)
  const [sheetHeight, setSheetHeight] = useState<DockedSheetHeight>('tall')
  // `auto` drops to fewer frames a second when the phone misses them; a chosen setting resets it.
  const [stepped, setStepped] = useState<{ from: QualitySetting, tier: QualityTier } | null>(null)
  const [topRef, top] = useElementHeight<HTMLDivElement>()
  const [bottomRef, bottom] = useElementHeight<HTMLDivElement>()

  const { status, place, weekend, paused, fellBack } = view
  const title = (match?.handle as { title?: string } | undefined)?.title
  const tier = stepped?.from === quality ? stepped.tier : quality === 'auto' ? 'standard' : quality
  const shot = useShot(view)
  const asking = place === 'live' && weekend !== null && weekend.asking >= 0
  const running = place === 'live' && !paused && !asking && !title && isActive
  const closeSheet = useCallback(() => void navigate('/', { replace: true }), [navigate])

  useEffect(() => {
    void festival.boot()
    const stopPause = onPause(() => void festival.pause())
    const stopResume = onResume(() => festival.resume())
    return () => {
      stopPause()
      stopResume()
    }
  }, [onPause, onResume])
  useEffect(() => festival.cover(title !== undefined), [title])
  useEffect(() => {
    if (fellBack)
      toast.push('Your last save could not be read, so the one before it was loaded.', 'error')
  }, [fellBack, toast])

  // Tests and the playtest build find places on the field through this, as `__mudfest` is found in App.tsx.
  useEffect(() => {
    if (isMockBuild)
      Object.assign(globalThis, { __mudfestStage: stage })
  }, [stage])

  useFieldFeel(place === 'live', running)
  const music = running && weekend ? musicFor(weekend) : null
  useEffect(() => playMusic(music), [music])
  useEffect(() => muteSound(!isActive), [isActive])
  useEffect(() => {
    if (place === 'end')
      stage?.picture.confetti()
  }, [place, stage])

  // Back closes what is in front, one thing at a time, then the app goes to the background.
  useBackButton({
    onBack: () => void navigate(-1),
    onExit: () => {
      if (title)
        closeSheet()
      else if (running)
        festival.setPaused(true)
      else if (place !== 'home')
        festival.goHome()
      else
        return false
    },
  })

  // Pausing puts a taller panel up. The field stays where it is behind it.
  const held = useRef(bottom)
  if (!(place === 'live' && paused))
    held.current = bottom
  const under = held.current
  const insets = useMemo(() => ({ top, bottom: under }), [top, under])
  const context = useMemo((): ScreenContext => ({ stage }), [stage])

  if (status === 'future' || status === 'corrupt') {
    return (
      <MobileShell column background="bg-base-100">
        <SaveProblem kind={status} words={SAVE_WORDS} onStartAgain={() => void festival.reset()} />
      </MobileShell>
    )
  }
  if (status === 'loading') {
    return (
      <MobileShell column background="bg-base-100">
        <LoadingState message="Opening the gate" inline />
      </MobileShell>
    )
  }

  const showsHint = running && weekend && stage && !view.career.learned.includes('tractor') && !view.straw && weekend.t > 25 && !weekend.jobs.some(({ sent }) => !sent) && worstMud(weekend) !== null
  return (
    <MobileShell column background="bg-base-100" insetBottom={false}>
      <div className="relative flex min-h-0 flex-1 flex-col" data-place={place}>
        <FieldView
          shot={shot}
          insets={insets}
          sign={signWords(view)}
          tier={tier}
          reducedMotion={still}
          lessRain={lessRain}
          active={isActive}
          sharpness={quality === 'eco' || (quality === 'auto' && tired) ? 'less' : 'full'}
          onStepDown={(next) => {
            setStepped({ from: quality, tier: next })
            prefs.update({ tired: true })
          }}
          onStage={setStage}
        />
        <FieldSurface view={view} picture={stage?.picture ?? null} still={still} />
        {showsHint ? <TractorHint weekend={weekend} picture={stage.picture} /> : null}
        {place === 'home'
          ? <HomePanel view={view} topRef={topRef} bottomRef={bottomRef} />
          : (
              <>
                <div ref={topRef} className="pointer-events-none relative z-10 [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
                  <TopBar view={view} title={place === 'end' ? 'The weekend’s over' : undefined} about={aboutWords(view)}>
                    {place === 'live' ? <LiveMeters view={view} /> : null}
                  </TopBar>
                </div>
                <div className="pointer-events-none flex-1" />
                <div ref={bottomRef} className="relative z-10 flex max-h-[84%] min-h-0 flex-col">
                  {place === 'book' ? <BookPanel view={view} /> : null}
                  {place === 'build' ? <BuildPanel view={view} thumbs={stage?.picture.thumbs ?? NO_THUMBS} /> : null}
                  {place === 'live' ? asking ? <TroubleCard view={view} /> : paused ? <PausedPanel view={view} /> : <LivePanel view={view} /> : null}
                  {place === 'night' ? <NightPanel view={view} /> : null}
                  {place === 'end' ? <EndPanel view={view} /> : null}
                </div>
              </>
            )}
        {title
          ? (
              <div className="absolute inset-0 z-20 flex flex-col justify-end">
                <DockedSheet title={title} height={sheetHeight} onHeightChange={setSheetHeight} onClose={closeSheet}>
                  <Outlet context={context} />
                </DockedSheet>
              </div>
            )
          : null}
      </div>
    </MobileShell>
  )
}
