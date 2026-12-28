import type { ReactNode } from 'react'
import type { Layout } from '@/lib/layout'
import { CONTROLS_TOP, drawnAt, PAD, PAIR, roundControls } from '@/lib/layout'
import { Bolt, Nameplate } from './Nameplate'

/** Sideways, how wide the Controls button is. */
const CONTROLS = 112

/** It cannot open anything over somebody talking. Its words fade until they have finished, and nothing moves. */
function ControlsButton({ className, isTalking, onPress }: { className: string, isTalking: boolean, onPress: () => void }) {
  return (
    <button type="button" data-press disabled={isTalking} className={`group pointer-events-auto rounded-full text-lg ${className}`} onClick={onPress}>
      <span className="group-disabled:opacity-55">Controls</span>
    </button>
  )
}

interface Around {
  layout: Layout
  scale: number
  isSwapped: boolean
  pad: ReactNode
  pair: ReactNode
  isTalking: boolean
  onControls: () => void
}

/** Upright: the shell below the little screen, with solid buttons. The F and the last bolt turn up in the story. */
export function Handheld({ layout, scale, isSwapped, pad, pair, hasF, hasBolt, isTalking, onControls }: Around & { hasF: boolean, hasBolt: boolean }) {
  const { frame, view, edge, fit } = layout
  const grow = { transform: `scale(${drawnAt(layout, scale)})` }
  const [near, far] = isSwapped ? [edge.right, edge.left] : [edge.left, edge.right]
  return (
    <div className="absolute inset-x-0 flex flex-col justify-evenly" style={{ top: frame.top + frame.height + 4, bottom: edge.bottom }}>
      {view.nameplate ? <Nameplate hasF={hasF} /> : null}
      <div className={`flex items-center justify-between ${isSwapped ? 'flex-row-reverse' : ''}`} style={{ paddingLeft: near, paddingRight: far }}>
        {/* Drawn larger or smaller about the middle of its place, so choosing a size moves nothing else. */}
        <div className="grid h-[162px] place-content-center" style={{ width: PAD * fit }}>
          <div className="flex size-[162px] items-center" style={grow}>
            {pad ?? <p className="text-[27px] leading-7 text-shell-ink">Tap the screen to walk there.</p>}
          </div>
        </div>
        <div className="grid h-[162px] place-content-center" style={{ width: PAIR * fit }}>
          <div style={grow}>{pair}</div>
        </div>
      </div>
      <div className="flex items-center justify-between px-[18px]">
        <Bolt />
        <ControlsButton isTalking={isTalking} onPress={onControls} className="h-[46px] w-[140px] bg-plate text-neutral-content" />
        <Bolt isMissing={!hasBolt} />
      </div>
    </div>
  )
}

/** Sideways: everything floats over the village. The pad and the pair each bring the quiet corner they lie in. */
export function Overlay({ layout, safeTop, scale, isSwapped, isFollow, solid, pad, pair, page, tags, action, isTalking, onControls }: Around & {
  safeTop: number
  /** A page over the right half. The buttons go away under it, so nothing is left half covered. */
  page: { left: number } | null
  isFollow: boolean
  solid: number
  tags: ReactNode
  action: ReactNode
}) {
  const { edge, middle, low, village } = layout
  const outer = isSwapped ? 'right' : 'left'
  const other = isSwapped ? 'left' : 'right'
  const grow = (side: 'left' | 'right') => ({ transform: `scale(${drawnAt(layout, scale)})`, transformOrigin: `bottom ${side}` })
  const controls = { right: edge.right, top: safeTop + CONTROLS_TOP, width: CONTROLS }
  const tagRoom = (page?.left ?? village.width - edge.right - CONTROLS) - edge.left - 8
  return (
    <div className="pointer-events-none absolute inset-0">
      {page
        ? null
        : (
            <>
              {/* In this order, because on a small screen they meet: the quiet ground gives way to a button, and following a thumb gives way to it. */}
              {isFollow
                ? <div className="pointer-events-auto absolute" style={{ [outer]: 0, bottom: 0, top: safeTop + 62, width: `calc(50% - ${middle / 2 - 30}px)`, minWidth: '40%', opacity: solid / 100 }}>{pad}</div>
                : null}
              <div className="pointer-events-none absolute h-11" style={controls}>
                <div data-testid="round-controls" data-hold className="pointer-events-auto absolute touch-none" style={roundControls(layout, safeTop, pad === null)} />
              </div>
              {isFollow
                ? null
                : <div className="absolute" style={{ [outer]: edge[outer], bottom: edge.bottom, width: PAD, height: PAD, opacity: solid / 100, ...grow(outer) }}>{pad}</div>}
              <div className="absolute" style={{ [other]: edge[other], bottom: edge.bottom, width: PAIR, height: PAD, opacity: solid / 100, ...grow(other) }}>{pair}</div>
              <div className="absolute" style={controls}>
                <ControlsButton isTalking={isTalking} onPress={onControls} className="lf-glass relative h-11 w-full" />
              </div>
            </>
          )}
      <div className="absolute" style={{ left: edge.left, top: safeTop + 12, width: tagRoom }}>{tags}</div>
      {action ? <div className="lf-tag absolute left-1/2 grid min-h-11 -translate-x-1/2 place-items-center px-4 py-2" style={{ width: middle, bottom: low }}>{action}</div> : null}
    </div>
  )
}
