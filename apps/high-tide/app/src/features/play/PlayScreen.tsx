import type { Ground } from '@/lib/ground'
import type { PlayView } from '@/lib/tide/session'
import { numberOf, scoopsFor, SHORE } from '@ld/high-tide-core'
import { useNavigate } from 'react-router'
import { BeachCanvas } from '@/components/beach/BeachCanvas'
import { useBeachRoom } from '@/components/beach/use-beach-room'
import { PauseIcon } from '@/components/icons'
import { Panel, RoundButton, Screen } from '@/components/Screen'
import { whereabouts } from '@/lib/ground'
import { morePlace } from '@/lib/places'
import { useSettings } from '@/lib/save/game'
import { spokenWave } from '@/lib/words'
import { PlayPanel } from './PlayPanel'
import { ShowHow, TipCard } from './TipCard'
import { useKeys } from './use-keys'
import { useNoises } from './use-noises'
import { usePlay } from './use-play'
import { useSpade } from './use-spade'

const HOW_TO = 'Arrow keys move a spade, and Shift moves it further. Space starts a scoop and ends it. P piles, D digs, U undoes, T lets the tide in and Escape pauses.'

/** What a screen reader is told as things happen. How it ended is read from the panel, which takes the focus. */
function spoken({ phase, note, scoops }: PlayView, of: number): string {
  if (phase === 'tide')
    return note ? spokenWave(note) : 'The tide’s coming in.'
  return phase === 'digging' && scoops.length > 0 ? `${of - scoops.length} of ${of} scoops left.` : ''
}

export interface PlayScreenProps {
  ground: Ground
  onBack: () => void
  /** Straight after an advert: a way to be rid of them, once. */
  isAfterAd?: boolean
}

/** One beach: dig it, let the tide in, and see. Everything else in the game is on the way to this. */
export function PlayScreen({ ground, onBack, isAfterAd = false }: PlayScreenProps) {
  const { beach } = ground
  const navigate = useNavigate()
  const { fasterTides, outline, tapInstead } = useSettings()
  const play = usePlay(ground, { isFaster: fasterTides })
  const { view: { phase, scoops, goes }, isPaused, setPaused, isMoving, isLively } = play
  const noises = useNoises(play)
  const isPlanning = phase === 'digging' && !isPaused
  const isOver = phase === 'won' || phase === 'lost'
  // The sand is fitted to the panel that is there while digging. The ones at the end are taller, and slide it up instead.
  const { boxRef, titleRef, panelRef, panel, view } = useBeachRoom(isPlanning)

  const of = scoopsFor(beach)
  const spade = useSpade({
    beach,
    view,
    isOn: isPlanning,
    isTapping: tapInstead,
    scoopsLeft: of - scoops.length,
    onScoop(scoop) {
      const result = play.dig(scoop)
      noises.dug(result, scoop)
      return result
    },
  })
  function letIn() {
    spade.putDown()
    play.letIn()
  }
  function pause() {
    if (!isOver)
      setPaused(true)
  }
  useKeys({ isOn: isPlanning, spade, onUndo: play.undo, onTide: letIn, onPause: () => isPaused ? setPaused(false) : pause() })

  function onFrame(milliseconds: number) {
    play.onFrame(milliseconds)
    noises.follow()
  }

  const isTipUp = isPlanning && scoops.length === 0 && !spade.hasStarted
  return (
    <Screen background="bg-sea-middle text-white" insetBottom={false} onBack={isPaused ? () => setPaused(false) : onBack}>
      <div ref={boxRef} className="relative min-h-0 flex-1 overflow-hidden" data-light={beach.isNight ? 'night' : undefined}>
        {view
          ? <BeachCanvas beach={beach} view={view} getTide={play.getTide} goes={goes} tier={isMoving ? 'smooth' : 'still'} isLively={isLively} onFrame={isMoving ? onFrame : undefined} overlay={spade.overlay} hasOutline={outline} panel={isPlanning || phase === 'tide' ? 0 : panel} />
          : null}
        <div role="application" aria-label={`${beach.name}, from above`} aria-describedby="how-to-dig" tabIndex={0} data-haptics="none" className="absolute inset-0 touch-none select-none outline-offset-[-6px]" {...spade.pointer} />
        <p id="how-to-dig" className="sr-only">{`${beach.tip} ${HOW_TO}`}</p>
        <header ref={titleRef} className="over-sea pointer-events-none absolute inset-x-0 top-0" style={{ paddingTop: 'calc(var(--safe-top) + 0.875rem)' }}>
          <div className="mx-auto flex w-full max-w-[34rem] items-start gap-3 px-[1.125rem] pb-2">
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-3xl leading-tight">{beach.name}</h1>
              <p className="text-[1.0625rem] font-bold leading-snug">{whereabouts(ground)}</p>
            </div>
            {isOver || isPaused ? null : <div className="pointer-events-auto"><RoundButton label="Pause" onPress={pause}><PauseIcon /></RoundButton></div>}
          </div>
        </header>
        {isTipUp && view ? <TipCard tip={beach.tip} top={view.top + SHORE * view.scale + 14} /> : null}
        {isTipUp && view && numberOf(beach) === 1 ? <ShowHow x={view.left + beach.castle.x * view.scale} y={view.top + (beach.castle.y - beach.castle.r - 40) * view.scale} /> : null}
        <Panel ref={panelRef} className={isOver || isPaused ? 'pb-4 pt-5' : 'min-h-[14rem] pb-6 pt-3.5 short:min-h-[12.5rem] short:pb-3'}>
          <PlayPanel ground={ground} play={play} spade={spade} onTide={letIn} />
          {isAfterAd && isPlanning ? <button type="button" className="btn btn-link mx-auto -mb-3 min-h-9 text-base" onClick={() => void navigate(morePlace('after-ad'))}>No ads</button> : null}
        </Panel>
        <p role="status" className="sr-only">{spoken(play.view, of)}</p>
      </div>
    </Screen>
  )
}
