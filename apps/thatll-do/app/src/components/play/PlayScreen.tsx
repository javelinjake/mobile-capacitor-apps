import type { Go } from '@ld/thatll-do-core'
import type { PointerEvent, ReactNode } from 'react'
import type { Ending } from './play-loop'
import type { Round } from './use-play'
import { RAM } from '@ld/thatll-do-core'
import { useEffect, useRef } from 'react'
import { useRoom } from '@/components/field/use-room'
import { HomeIcon, PauseIcon } from '@/components/icons'
import { Panel } from '@/components/Panel'
import { RoundButton, Screen } from '@/components/Screen'
import { useSave } from '@/lib/save/game'
import { clockWords } from '@/lib/words'
import { hasRam, LATE, noteFor } from './feedback'
import { HowToRun } from './HowToRun'
import { KeepYourDistance } from './KeepYourDistance'
import { PauseSheet } from './PauseSheet'
import { usePlay } from './use-play'

/** The height of the bar at the top and the panel at the bottom. The field fills what is between them. */
const TOP = 'top-[calc(var(--safe-top)+5.25rem)] short:top-[calc(var(--safe-top)+4.25rem)]'
const PANEL = 'h-[calc(var(--safe-bottom)+8.75rem)] short:h-[calc(var(--safe-bottom)+7.5rem)]'
const ABOVE_PANEL = 'bottom-[calc(var(--safe-bottom)+8.75rem)] short:bottom-[calc(var(--safe-bottom)+7.5rem)]'

function Clock({ left }: { left: number }) {
  return (
    <p className={`grid h-12 min-w-[5.25rem] place-items-center rounded-full px-3 text-[1.375rem] font-bold leading-none text-base-100 ${left < LATE ? 'bg-late' : 'bg-ink'}`}>
      <span className="sr-only">Time left: </span>
      <span className="pt-1">{clockWords(left)}</span>
    </p>
  )
}

export interface PlayScreenProps {
  round: Round
  name: string
  tip: string
  onBegin: () => void
  onOver: (go: Go, ending: Ending) => void
  /** Another go at the same thing. Left out where a go counts whatever happens. */
  onAgain?: () => void
  onLeave: () => void
  onHome: () => void
  /** The panel that goes over the field once it has ended. */
  result: ReactNode
  /** Goes over everything, such as the question before leaving a trial. */
  children?: ReactNode
}

/** A field being played, from the first press to the result. The result itself is the caller's. */
export function PlayScreen({ round, name, tip, onBegin, onOver, onAgain, onLeave, onHome, result, children }: PlayScreenProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { stage, middle, room } = useRoom()
  const { settings, seen } = useSave()
  const play = usePlay(round, { canvas, room, onBegin, onOver })
  const { phase, tally, steering, isTooClose, pause, callItADay } = play
  const { count } = round.flock
  const isPlaying = phase === 'ready' || phase === 'running'
  // Nobody has ever run anywhere yet.
  const isLearning = !seen.howToRun && phase !== 'over'

  useEffect(() => {
    if (!isPlaying)
      return
    function keyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey)
        return
      if (event.key === 'Escape' || event.key.toLowerCase() === 'p')
        pause()
      else if (!steering.keyDown(event.key))
        return
      event.preventDefault()
    }
    const keyUp = (event: KeyboardEvent) => steering.keyUp(event.key)
    const letGo = () => steering.letGo()
    window.addEventListener('keydown', keyDown)
    window.addEventListener('keyup', keyUp)
    window.addEventListener('blur', letGo)
    return () => {
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', letGo)
    }
  }, [isPlaying, pause, steering])

  const placeOf = (event: PointerEvent<HTMLElement>) => {
    const { left, top } = event.currentTarget.getBoundingClientRect()
    return { x: event.clientX - left, y: event.clientY - top }
  }

  function fingerDown(event: PointerEvent<HTMLElement>) {
    if (!isPlaying || event.button !== 0 || (event.target as Element).closest('button'))
      return
    event.currentTarget.setPointerCapture?.(event.pointerId)
    steering.fingerDown(event.pointerId, placeOf(event))
  }

  return (
    // Back pauses. Once it is over, it leaves.
    <Screen onBack={isPlaying ? pause : onLeave} isWide insetBottom={false}>
      <main
        ref={stage}
        className={`relative min-h-0 flex-1 select-none overflow-hidden ${isPlaying ? 'touch-none' : ''}`}
        onPointerDown={fingerDown}
        onPointerMove={event => steering.fingerMoved(event.pointerId, placeOf(event))}
        onPointerUp={event => steering.fingerUp(event.pointerId)}
        onPointerCancel={event => steering.fingerUp(event.pointerId)}
      >
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 block h-full w-full" />
        <div ref={middle} className={`pointer-events-none absolute inset-x-0 ${TOP} ${ABOVE_PANEL}`}>
          {isLearning ? <HowToRun steering={settings.steering} /> : null}
        </div>

        <header className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 pl-[1.125rem] pr-3" style={{ paddingTop: 'calc(var(--safe-top) + 1rem)' }}>
          {phase === 'over'
            ? <RoundButton label="Home" onPress={onHome}><HomeIcon /></RoundButton>
            : (
                <>
                  <h1 className="min-w-0 leading-none">
                    <span className="block whitespace-nowrap text-[2.375rem] font-extrabold leading-[0.95] thin:text-[1.75rem]">{`${tally.home} of ${count}`}</span>
                    <span className="block whitespace-nowrap text-lg font-semibold leading-tight thin:text-base">through the gate</span>
                  </h1>
                  <div className="flex shrink-0 items-center gap-2">
                    {tally.left === null ? null : <Clock left={tally.left} />}
                    <RoundButton label="Pause" onPress={pause}><PauseIcon /></RoundButton>
                  </div>
                </>
              )}
        </header>

        {phase === 'over' || isLearning
          ? null
          : (
              <Panel className={PANEL}>
                {phase === 'ready'
                  ? (
                      <div className="pt-4 short:pt-3">
                        <h2 className="truncate text-[1.625rem] font-extrabold leading-tight">{name}</h2>
                        <p className="text-lg font-medium leading-[1.35] short:text-[1.0625rem]">{tip}</p>
                      </div>
                    )
                  : (
                      <div className="flex flex-col items-center gap-2.5 pt-3.5 text-center short:gap-1.5 short:pt-2.5">
                        <p className="text-lg font-semibold leading-snug short:text-base">{noteFor({ count, home: tally.home, ram: hasRam(round.flock, RAM) })}</p>
                        {tally.home > 0
                          ? <button type="button" className="btn btn-primary btn-main h-[3.75rem] min-h-0 w-full short:h-14" onClick={callItADay}>That’ll do</button>
                          : null}
                      </div>
                    )}
              </Panel>
            )}
        {phase === 'over' ? result : null}
      </main>
      <PauseSheet open={phase === 'paused' && !isTooClose} tally={tally} count={count} onCarryOn={play.carryOn} onAgain={onAgain} onLeave={onLeave} />
      {isTooClose ? <KeepYourDistance onDone={play.carryOn} /> : null}
      {children}
    </Screen>
  )
}
