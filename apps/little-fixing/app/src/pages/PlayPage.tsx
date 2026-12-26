import type { Screen } from '@ld/little-fixing-core'
import type { PageProps, PageRoom } from '@/components/page-props'
import type { Hold } from '@/features/buttons/WalkPad'
import type { VillageHandle } from '@/features/village/VillageWindow'
import type { Session } from '@/game/session'
import type { Layout } from '@/lib/layout'
import type { Prefs } from '@/lib/prefs'
import { lightAt, monthOf, rooms } from '@ld/little-fixing-core'
import { setStatusBarAppearance } from '@ld/native'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SpeechBox } from '@/components/SpeechBox'
import { useFingers } from '@/features/buttons/fingers'
import { useMainButton } from '@/features/buttons/main-button'
import { pressArrow } from '@/features/buttons/page-arrows'
import { Pair } from '@/features/buttons/Pair'
import { useKeys } from '@/features/buttons/use-keys'
import { WalkPad } from '@/features/buttons/WalkPad'
import { Handheld, Overlay } from '@/features/handheld/Frame'
import { ActionWords, StatusLine, StatusTags } from '@/features/handheld/Status'
import { CountsQuestion } from '@/features/phone/CountsQuestion'
import { useReachable } from '@/features/phone/use-reachable'
import { Listening } from '@/features/village/Listening'
import { VillageWindow } from '@/features/village/VillageWindow'
import { useGame, useShown } from '@/game/game'
import { layoutFor, quietCorners } from '@/lib/layout'
import { scaleOf, tapsGround, usePrefs } from '@/lib/prefs'
import { useCalm } from '@/lib/use-calm'
import { PROBE, useScreen } from '@/lib/use-screen'
import { PAGES } from './panels'

/** Points the words along the bottom take up when the phone is sideways. */
const ACTION_BAR = 68
/** The least the speech box takes along the bottom of the picture, three lines and a name, and the gap under it. */
const SPEECH = 130
const UNDER_SPEECH = 6
/** Sideways, the narrowest a page on the right can be. */
const LEAST_PAGE = 340
/** Upright: shorter than this, and a page does not fit on the little screen. */
const LEAST_HIGH = 300
/** Upright: a frame narrower than this has no room for everything the top line can say. */
const NARROW = 330
/** The larger words, a little smaller or closer: there is room for two lines of what to do next, and not for three. */
const twoLines = (words: Prefs['words'], isNarrow: boolean) => words !== 'large' ? '' : isNarrow ? 'text-[1.5rem] leading-[26px]' : 'leading-[27px]'

export function PlayPage() {
  const probe = useRef<HTMLDivElement>(null)
  const screen = useScreen(probe)
  const game = useGame()
  return (
    <>
      <div ref={probe} className={PROBE} aria-hidden="true" />
      {screen && game ? <Play screen={screen} session={game.session} /> : null}
    </>
  )
}

function Play({ screen, session }: { screen: Screen, session: Session }) {
  const shown = useShown(session)
  const prefs = usePrefs()
  const isCalm = useCalm()
  const picture = useRef<VillageHandle>(null)
  const layout = useMemo(() => layoutFor(screen), [screen])
  // The tallest it has been since they began, so the picture does not go up and down between a long line and a short one.
  const [tallest, setTallest] = useState(0)
  const onHeight = useCallback((height: number) => setTallest(now => height === 0 ? 0 : Math.max(now, height)), [])
  const { shape } = layout.view
  const isUpright = shape === 'upright'
  const isNarrow = layout.frame.width < NARROW
  const { walk } = prefs[shape]
  const { line, page } = shown
  const fingers = useFingers()
  const { box: openPage, press: pressMain } = useMainButton(page)
  useReachable(openPage)
  // On a page A does what the page is for.
  const pressA = useCallback(() => {
    if (!session.pressA())
      pressMain()
  }, [session, pressMain])
  useKeys({ hold: session.hold, pressA, pressB: session.pressB })
  // And the arrows go to whatever is on it for them.
  const hold = useCallback<Hold>((who, direction) => {
    if (direction && session.getShown().page)
      pressArrow(openPage.current, direction)
    session.hold(who, direction)
  }, [session, openPage])

  // The phone's own clock and battery are dark, except over a dark picture: a room's walls, and outside at night.
  const isDarkBehind = !isUpright && (!rooms[shown.room].outside || lightAt(shown.save.minute, monthOf(shown.save.day)).lamps > 0.5)
  useEffect(() => {
    void setStatusBarAppearance({ light: isDarkBehind })
  }, [isDarkBehind])

  // Turning the phone, or changing how you walk, lets go of whatever was held. Nothing else changes.
  useEffect(() => () => session.letGo(), [session, shape, walk, prefs.isSwapped])

  // Sideways the buttons lie over the village, so each set keeps the ground round it.
  const quiet = isUpright ? undefined : quietCorners(layout, scaleOf(prefs.sideways.size, shape), prefs.isSwapped)
  const tapAt = (x: number, y: number) => picture.current?.tapAt(x, y)
  /**
   * With "Just tap" there is no other way to walk, and the picture stops at the edge of a place with a door right beside A.
   * So a thumb that misses A and B still taps the village, unless it is near one with only open ground behind it.
   */
  function onMiss(x: number, y: number, isNear: boolean) {
    if (isNear && (line || page || !picture.current?.isSomethingAt(x, y)))
      return false
    tapAt(x, y)
    return true
  }
  const pad = walk === 'tap'
    ? null
    : <WalkPad key={`${shape} ${walk}`} walk={walk} hold={hold} isGlass={!isUpright} quiet={quiet?.walk} onTap={tapAt} />
  const pair = <Pair isSwapped={prefs.isSwapped} isGlass={!isUpright} quiet={quiet?.press} hint={line ? 'go on' : page ? null : shown.hint} onA={pressA} onB={session.pressB} onMiss={walk === 'tap' ? onMiss : undefined} />
  const room = page && PAGES[page.kind].room
  // Sideways some pages are on the right, and the picture slides over so you can still see yourself.
  const side = !isUpright && room === 'side' ? sideBox(layout, screen) : null
  // Upright a whole page is a little narrower than the frame round the picture, which would show down both sides of it.
  const isOverFrame = isUpright && room !== null && isWhole(room, layout, screen)
  const openControls = () => session.open({ kind: 'controls' })

  return (
    <main
      className={`lf-all fixed inset-0 ${isUpright ? 'lf-shell' : 'bg-neutral'}`}
      data-shape={shape}
      data-shell={prefs.shell}
      data-room={shown.room}
      data-at={`${shown.at.x},${shown.at.y}`}
      data-facing={shown.facing}
      {...fingers}
    >
      {isUpright
        ? (
            <div key="frame" className={`lf-frame absolute flex flex-col justify-between ${isOverFrame ? 'invisible' : ''}`} style={layout.frame}>
              <StatusLine save={shown.save} isNarrow={isNarrow} />
              {/* A page covers most of this line but not all of it. And what is next can wait until they have finished talking. */}
              <div className={`grid h-[54px] place-items-center px-4 text-neutral-content ${twoLines(prefs.words, isNarrow)} ${page || line ? 'invisible' : ''}`}><ActionWords hint={shown.hint} goal={shown.goal} /></div>
            </div>
          )
        : null}

      <VillageWindow
        key="village"
        ref={picture}
        session={session}
        box={layout.village}
        view={layout.view}
        bottomRoom={isUpright ? 0 : layout.edge.bottom + ACTION_BAR}
        wordsRoom={Math.max(SPEECH, tallest + UNDER_SPEECH) + (isUpright ? 0 : layout.low)}
        aside={side ? side.width / 2 : 0}
        isCalm={isCalm}
        tapsGround={tapsGround(prefs, shape)}
      />
      <Listening key="listening" shown={shown} />

      {isUpright
        ? <Handheld key="handheld" layout={layout} scale={scaleOf(prefs.upright.size, shape)} isSwapped={prefs.isSwapped} pad={pad} pair={pair} hasF={shown.save.fitted['missing-f'] !== undefined} hasBolt={shown.save.seen.includes('the-bolt')} isTalking={line !== null} onControls={openControls} />
        : (
            <Overlay
              key="overlay"
              layout={layout}
              safeTop={screen.safe.top}
              scale={scaleOf(prefs.sideways.size, shape)}
              isSwapped={prefs.isSwapped}
              isFollow={walk === 'follow'}
              solid={prefs.solid}
              pad={pad}
              pair={pair}
              page={side}
              // A page in the middle would cover half of them.
              tags={room === 'screen' ? null : <StatusTags save={shown.save} />}
              action={line || page ? null : <ActionWords hint={shown.hint} goal={shown.goal} />}
              isTalking={line !== null}
              onControls={openControls}
            />
          )}

      <SpeechBox
        key="speech"
        line={line}
        onNext={session.pressA}
        onHeight={onHeight}
        style={isUpright
          ? { left: layout.village.left + 6, width: layout.village.width - 12, bottom: screen.height - layout.village.top - layout.village.height + UNDER_SPEECH }
          : { left: (screen.width - layout.middle) / 2, width: layout.middle, top: screen.safe.top + 8, bottom: layout.low }}
      />
      <div ref={openPage} key="page" className="contents">
        {page && room ? <OpenPage key={page.kind} page={page} shown={shown} shape={shape} play={session} style={side ?? boxFor(room, layout, screen)} /> : null}
      </div>
      <CountsQuestion />
    </main>
  )
}

function OpenPage(props: PageProps) {
  // Each page is only ever given its own kind: the table is keyed by it.
  const { Page } = PAGES[props.page.kind] as { Page: (props: PageProps) => React.ReactNode }
  return <Page {...props} />
}

/** Where a page goes: over the little screen or between the thumbs, or over everything. */
function boxFor(room: PageRoom, layout: Layout, screen: Screen) {
  return isWhole(room, layout, screen) ? wholeBox(layout, screen) : pageBox(layout, screen)
}

function isWhole(room: PageRoom, layout: Layout, screen: Screen) {
  return room === 'whole' || pageBox(layout, screen).height < LEAST_HIGH
}

function pageBox({ village: box, view, middle, edge }: Layout, screen: Screen) {
  if (view.shape === 'upright')
    return { left: box.left, top: box.top, width: box.width, height: box.height + 48, borderRadius: '4px 4px 26px 26px' }
  const top = screen.safe.top + 8
  return { left: (screen.width - middle) / 2, top, width: middle, height: screen.height - top - Math.max(8, edge.bottom - 14) }
}

/** Sideways: the right half, or a little more of a small phone. Below the phone's own clock and battery, which are light. */
function sideBox({ edge }: Layout, { width, height, safe }: Screen) {
  const page = Math.min(width, Math.max(width / 2, LEAST_PAGE))
  return { left: width - page, top: safe.top, width: page, height: height - safe.top, borderRadius: 0, paddingRight: Math.max(0, edge.right - 14), paddingBottom: Math.max(0, safe.bottom - 14) }
}

/** Buttons and all. Upright the shell still shows round it; sideways it goes from edge to edge. */
function wholeBox({ frame, view }: Layout, { width, height, safe }: Screen) {
  if (view.shape === 'sideways')
    return { left: 0, top: safe.top, width, height: height - safe.top, borderRadius: 0, paddingLeft: safe.left, paddingRight: safe.right, paddingBottom: Math.max(0, safe.bottom - 14) }
  return { left: safe.left + 8, top: frame.top, width: width - safe.left - safe.right - 16, height: height - frame.top - safe.bottom - 8 }
}
