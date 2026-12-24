import type { Screen } from '@ld/little-fixing-core'
import type { VillageHandle } from '@/features/village/VillageWindow'
import type { Layout } from '@/lib/layout'
import { lightAt, village } from '@ld/little-fixing-core'
import { isNativePlatform, setStatusBarAppearance } from '@ld/native'
import { useReducedEffects } from '@ld/react-utils'
import { useEffect, useMemo, useRef } from 'react'
import { Pair } from '@/features/buttons/Pair'
import { useSecondThumb } from '@/features/buttons/second-thumb'
import { useKeys } from '@/features/buttons/use-keys'
import { WalkPad } from '@/features/buttons/WalkPad'
import { Bolt, Nameplate } from '@/features/handheld/Nameplate'
import { ActionWords, StatusLine, StatusTags } from '@/features/handheld/Status'
import { ControlsPanel } from '@/features/panels/ControlsPanel'
import { EndPanel } from '@/features/panels/EndPanel'
import { PlasticPanel } from '@/features/panels/PlasticPanel'
import { SpeechBox } from '@/features/panels/SpeechBox'
import { VillageWindow } from '@/features/village/VillageWindow'
import { session, useShown } from '@/game/game'
import { layoutFor, LEAST_SCALE, PAD, PAIR } from '@/lib/layout'
import { scaleOf, usePrefs } from '@/lib/prefs'
import { PROBE, useScreen } from '@/lib/use-screen'

/** Points the words along the bottom take up when the phone is sideways. */
const ACTION_BAR = 68
/** Sideways, the Controls button, and the narrowest a page on the right can be. */
const CONTROLS = 112
const LEAST_PAGE = 340
/** Upright: shorter than this, and all five plastics cannot be in sight on the little screen. */
const LEAST_HIGH = 300
/** Where Android and iPadOS start to call a screen large, and stop letting an app choose which way up it goes. */
const LARGE = 600

export function PlayPage() {
  const probe = useRef<HTMLDivElement>(null)
  const screen = useScreen(probe)
  return (
    <>
      <div ref={probe} className={PROBE} aria-hidden="true" />
      {screen ? <Play screen={screen} /> : null}
    </>
  )
}

function Play({ screen }: { screen: Screen }) {
  const shown = useShown()
  const prefs = usePrefs()
  const isCalm = useReducedEffects()
  const picture = useRef<VillageHandle>(null)
  const layout = useMemo(() => layoutFor(screen), [screen])
  const { shape } = layout.view
  const isUpright = shape === 'upright'
  const { walk } = prefs[shape]
  const secondThumb = useSecondThumb()
  useKeys(session)

  // The phone's own clock and battery are dark, except over a dark picture: your room's walls, and the garden at night.
  const isDarkBehind = !isUpright && (shown.room === 'room' || lightAt(shown.save.minute).lamps > 0.5)
  useEffect(() => {
    void setStatusBarAppearance({ light: isDarkBehind })
  }, [isDarkBehind])

  // Turning the phone, or changing how you walk, lets go of whatever was held. Nothing else changes.
  useEffect(() => () => session.letGo(), [shape, walk, prefs.isSwapped])

  const pad = walk === 'tap'
    ? null
    : <WalkPad key={`${shape} ${walk}`} walk={walk} hold={session.hold} isGlass={!isUpright} onTap={(x, y) => picture.current?.tapAt(x, y)} />
  const pair = <Pair isSwapped={prefs.isSwapped} isGlass={!isUpright} hint={shown.hint} onA={session.pressA} onB={session.pressB} />
  const page = pageBox(layout, screen)
  const canLock = isNativePlatform() && Math.min(window.screen.width, window.screen.height) < LARGE
  // Sideways the plastics are on the right, and the picture slides over so you can still see yourself.
  const side = !isUpright && shown.panel === 'plastic' ? sideBox(layout, screen) : null
  const plasticPage = side ?? (page.height < LEAST_HIGH ? wholeBox(layout, screen) : page)

  return (
    <main className={`fixed inset-0 overflow-hidden ${isUpright ? 'lf-shell' : 'bg-neutral'}`} data-shape={shape} data-room={shown.room} data-at={`${shown.at.x},${shown.at.y}`} data-facing={shown.facing} {...secondThumb}>
      {isUpright
        ? (
            <div key="frame" className="lf-frame absolute flex flex-col justify-between" style={layout.frame}>
              <StatusLine save={shown.save} />
              <div className="grid h-[54px] place-items-center px-4 text-neutral-content"><ActionWords hint={shown.hint} goal={shown.goal} /></div>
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
        aside={side ? side.width / 2 : 0}
        isCalm={isCalm}
        label={`${shown.room === 'room' ? 'Your room' : 'The front garden and the lane'}. ${shown.goal}.`}
      />

      {isUpright
        ? <Handheld key="handheld" layout={layout} scale={scaleOf(prefs.upright.size, shape)} isSwapped={prefs.isSwapped} pad={pad} pair={pair} />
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
              tags={shown.isOut || shown.panel === 'controls' ? null : <StatusTags save={shown.save} />}
              action={shown.line || shown.panel || shown.isOut ? null : <ActionWords hint={shown.hint} goal={shown.goal} />}
            />
          )}

      <SpeechBox
        key="speech"
        line={shown.line}
        onNext={session.pressA}
        style={isUpright
          ? { left: layout.village.left + 6, width: layout.village.width - 12, bottom: screen.height - layout.village.top - layout.village.height + 6 }
          : { left: (screen.width - layout.middle) / 2, width: layout.middle, bottom: layout.low }}
      />
      {shown.panel === 'plastic' ? <PlasticPanel village={village} save={shown.save} style={plasticPage} onChoose={session.choosePlastic} onClose={session.pressB} /> : null}
      {shown.panel === 'controls' ? <ControlsPanel prefs={prefs} shape={shape} canLock={canLock} style={page} onClose={session.closeControls} /> : null}
      {shown.isOut ? <EndPanel style={page} isAsking={shown.isAskingAgain} onStay={session.stayHere} onAsk={session.askAgain} onCancel={session.goBack} onAgain={session.startAgain} /> : null}
    </main>
  )
}

/** Where a page goes: over the little screen, or between the thumbs. */
function pageBox({ village: box, view, middle, edge }: Layout, screen: Screen) {
  if (view.shape === 'upright')
    return { left: box.left, top: box.top, width: box.width, height: box.height + 48, borderRadius: '4px 4px 26px 26px' }
  const top = screen.safe.top + 8
  return { left: (screen.width - middle) / 2, top, width: middle, height: screen.height - top - Math.max(8, edge.bottom - 14) }
}

/** Sideways: the right half, from top to bottom, or a little more of a small phone. */
function sideBox({ edge }: Layout, { width, safe }: Screen) {
  const page = Math.min(width, Math.max(width / 2, LEAST_PAGE))
  return { left: width - page, top: 0, width: page, height: '100%', borderRadius: 0, paddingTop: safe.top, paddingRight: Math.max(0, edge.right - 14), paddingBottom: Math.max(0, safe.bottom - 14) }
}

/** Upright on the smallest phones: the whole handheld, buttons and all. */
function wholeBox({ frame }: Layout, { width, height, safe }: Screen) {
  return { left: safe.left + 8, top: frame.top, width: width - safe.left - safe.right - 16, height: height - frame.top - safe.bottom - 8 }
}

function ControlsButton({ className }: { className: string }) {
  return <button type="button" data-press className={`pointer-events-auto rounded-full text-lg ${className}`} onClick={session.openControls}>Controls</button>
}

interface Around {
  layout: Layout
  scale: number
  isSwapped: boolean
  pad: React.ReactNode
  pair: React.ReactNode
}

/** Upright: the shell below the little screen, with solid buttons. */
function Handheld({ layout, scale, isSwapped, pad, pair }: Around) {
  const { frame, view, edge, fit } = layout
  const grow = { transform: `scale(${Math.max(LEAST_SCALE, scale * fit)})` }
  const [near, far] = isSwapped ? [edge.right, edge.left] : [edge.left, edge.right]
  return (
    <div className="absolute inset-x-0 flex flex-col justify-evenly" style={{ top: frame.top + frame.height + 4, bottom: edge.bottom }}>
      {view.nameplate ? <Nameplate /> : null}
      <div className={`flex items-center justify-between ${isSwapped ? 'flex-row-reverse' : ''}`} style={{ paddingLeft: near, paddingRight: far }}>
        {/* Drawn larger or smaller about the middle of its place, so choosing a size moves nothing else. */}
        <div className="grid h-[162px] place-content-center" style={{ width: PAD * fit }}>
          <div className="flex size-[162px] items-center" style={grow}>
            {pad ?? <p className="text-[27px] leading-7 text-neutral">Tap the screen to walk there.</p>}
          </div>
        </div>
        <div className="grid h-[162px] place-content-center" style={{ width: PAIR * fit }}>
          <div style={grow}>{pair}</div>
        </div>
      </div>
      <div className="flex items-center justify-between px-[18px]">
        <Bolt />
        <ControlsButton className="h-[46px] w-[140px] bg-neutral text-neutral-content" />
        <Bolt isMissing />
      </div>
    </div>
  )
}

/** Sideways: everything floats over the village, and a tap between two buttons still lands on it. */
function Overlay({ layout, safeTop, scale, isSwapped, isFollow, solid, pad, pair, page, tags, action }: Around & {
  safeTop: number
  /** A page over the right half. The buttons go away under it, so nothing is left half covered. */
  page: { left: number } | null
  isFollow: boolean
  solid: number
  tags: React.ReactNode
  action: React.ReactNode
}) {
  const { edge, middle, low, fit, village } = layout
  const outer = isSwapped ? 'right' : 'left'
  const other = isSwapped ? 'left' : 'right'
  const grow = (side: 'left' | 'right') => ({ transform: `scale(${Math.max(LEAST_SCALE, scale * fit)})`, transformOrigin: `bottom ${side}` })
  const tagRoom = (page?.left ?? village.width - edge.right - CONTROLS) - edge.left - 8
  return (
    <div className="pointer-events-none absolute inset-0">
      {page
        ? null
        : (
            <>
              {isFollow
                ? <div className="pointer-events-auto absolute" style={{ [outer]: 0, bottom: 0, top: safeTop + 62, width: `calc(50% - ${middle / 2 - 30}px)`, minWidth: '40%', opacity: solid / 100 }}>{pad}</div>
                : <div className="absolute" style={{ [outer]: edge[outer], bottom: edge.bottom, width: PAD, height: PAD, opacity: solid / 100, ...grow(outer) }}>{pad}</div>}
              <div className="absolute" style={{ [other]: edge[other], bottom: edge.bottom, width: PAIR, height: PAD, opacity: solid / 100, ...grow(other) }}>{pair}</div>
              <div className="absolute" style={{ right: edge.right, top: safeTop + 10, width: CONTROLS }}>
                <ControlsButton className="lf-glass h-11 w-full" />
              </div>
            </>
          )}
      <div className="absolute" style={{ left: edge.left, top: safeTop + 12, width: tagRoom }}>{tags}</div>
      {action ? <div className="lf-tag absolute left-1/2 grid min-h-11 -translate-x-1/2 place-items-center px-4 py-2" style={{ width: middle, bottom: low }}>{action}</div> : null}
    </div>
  )
}
