import type { Screen } from '@ld/little-fixing-core'
import type { VillageHandle } from '@/features/village/VillageWindow'
import type { Layout } from '@/lib/layout'
import { village } from '@ld/little-fixing-core'
import { useReducedEffects } from '@ld/react-utils'
import { useEffect, useMemo, useRef } from 'react'
import { Pair } from '@/features/buttons/Pair'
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
  useKeys(session)

  // Turning the phone, or changing how you walk, lets go of whatever was held. Nothing else changes.
  useEffect(() => () => session.letGo(), [shape, walk, prefs.isSwapped])

  const pad = walk === 'tap'
    ? null
    : <WalkPad key={`${shape} ${walk}`} walk={walk} hold={session.hold} isGlass={!isUpright} onTap={(x, y) => picture.current?.tapAt(x, y)} />
  const pair = <Pair isSwapped={prefs.isSwapped} isGlass={!isUpright} hint={shown.hint} onA={session.pressA} onB={session.pressB} />
  const page = pageBox(layout, screen)

  return (
    <main className={`fixed inset-0 overflow-hidden ${isUpright ? 'lf-shell' : 'bg-neutral'}`} data-shape={shape} data-room={shown.room} data-at={`${shown.at.x},${shown.at.y}`} data-facing={shown.facing}>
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
              tags={<StatusTags save={shown.save} />}
              action={shown.line || shown.panel || shown.isOut ? null : <ActionWords hint={shown.hint} goal={shown.goal} />}
            />
          )}

      <SpeechBox
        key="speech"
        line={shown.line}
        onNext={session.pressA}
        style={isUpright
          ? { left: layout.village.left + 6, width: layout.village.width - 12, bottom: screen.height - layout.village.top - layout.village.height + 6 }
          : { left: (screen.width - layout.middle) / 2, width: layout.middle, bottom: Math.max(14, layout.edge.bottom - 8) }}
      />
      {shown.panel === 'plastic' ? <PlasticPanel village={village} save={shown.save} style={page} onChoose={session.choosePlastic} onClose={session.pressB} /> : null}
      {shown.panel === 'controls' ? <ControlsPanel prefs={prefs} shape={shape} style={page} onClose={session.closeControls} /> : null}
      {shown.isOut ? <EndPanel style={page} onStay={session.stayHere} onAgain={session.startAgain} /> : null}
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
        <div className="grid h-[162px] place-items-center" style={{ width: PAD * fit }}>
          <div className="flex size-[162px] items-center" style={grow}>
            {pad ?? <p className="text-[27px] leading-7 text-neutral">Tap the screen to walk there.</p>}
          </div>
        </div>
        <div className="grid h-[162px] place-items-center" style={{ width: PAIR * fit }}>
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
function Overlay({ layout, safeTop, scale, isSwapped, isFollow, solid, pad, pair, tags, action }: Around & {
  safeTop: number
  isFollow: boolean
  solid: number
  tags: React.ReactNode
  action: React.ReactNode
}) {
  const { edge, middle } = layout
  const outer = isSwapped ? 'right' : 'left'
  const other = isSwapped ? 'left' : 'right'
  const grow = (side: 'left' | 'right') => ({ transform: `scale(${scale})`, transformOrigin: `bottom ${side}` })
  return (
    <div className="pointer-events-none absolute inset-0">
      {isFollow
        ? <div className="pointer-events-auto absolute" style={{ [outer]: 0, bottom: 0, top: safeTop + 62, width: `calc(50% - ${middle / 2 - 30}px)`, minWidth: '40%', opacity: solid / 100 }}>{pad}</div>
        : <div className="absolute" style={{ [outer]: edge[outer], bottom: edge.bottom, width: PAD, height: PAD, opacity: solid / 100, ...grow(outer) }}>{pad}</div>}
      <div className="absolute" style={{ [other]: edge[other], bottom: edge.bottom, width: PAIR, height: PAD, opacity: solid / 100, ...grow(other) }}>{pair}</div>
      <div className="absolute" style={{ left: edge.left, top: safeTop + 12 }}>{tags}</div>
      <div className="absolute" style={{ right: edge.right, top: safeTop + 10 }}>
        <ControlsButton className="lf-glass h-11 w-[112px]" />
      </div>
      {action ? <div className="lf-tag absolute left-1/2 grid min-h-11 -translate-x-1/2 place-items-center px-4 py-2" style={{ width: middle, bottom: Math.max(16, edge.bottom - 6) }}>{action}</div> : null}
    </div>
  )
}
