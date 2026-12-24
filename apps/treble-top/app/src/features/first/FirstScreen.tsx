import type { Flick, Point } from '@ld/treble-top-core'
import type { ShownDart } from '@/components/throwing/ThrowingBoard'
import { flickFromBar, hitAt, howItFelt, land, PLAIN_BOARD, sayBed, sayWeight, STRENGTH, strengthFrom } from '@ld/treble-top-core'
import { useState } from 'react'
import { Screen, ScreenActions } from '@/components/Screen'
import { ThrowChoice } from '@/components/ThrowChoice'
import { FlickArrow, TapToThrow } from '@/components/throwing/ThrowControls'
import { ThrowingBoard } from '@/components/throwing/ThrowingBoard'
import { useBar } from '@/components/throwing/use-bar'
import { useSight } from '@/components/throwing/use-sight'
import { useThrowKeys } from '@/components/throwing/use-throw-keys'
import { haptics } from '@/lib/haptics'
import { changeSettings, game, useSave } from '@/lib/save/game'
import { playSound, playThud } from '@/lib/sounds/sounds'
import { ShowHow } from './ShowHow'

const TO_GO = ['Three to warm up. None of them count.', 'Two to go', 'Last one', 'You’ll do.']
/** The longest of those takes two lines. Room for both is always kept, so the board stays put from dart to dart. */
const TWO_LINES = 'min-h-[calc(var(--safe-top)+5.125rem)]'

interface FirstScreenProps {
  /** What the button says once the three are thrown, and where it goes. */
  next: { label: string, onPress: () => void }
  onBack: () => void
}

/**
 * The throw, taught once: what the two moves are, then three darts that don’t count. The three also say how hard this
 * player flicks, so a short or stiff thumb has nothing to put right in Settings.
 */
export function FirstScreen({ next, onBack }: FirstScreenProps) {
  const { settings, darts: set } = useSave()
  const [isThrowing, setThrowing] = useState(false)
  const [darts, setDarts] = useState<ShownDart[]>([])
  const [flicks, setFlicks] = useState<Flick[]>([])
  const [said, setSaid] = useState('')
  const isDone = darts.length >= STRENGTH.warmUpThrows
  const canThrow = isThrowing && !isDone

  function throwOne(aim: Point, flick: Flick) {
    if (!canThrow)
      return
    const spot = land(aim, flick, Math.random)
    const thrown = [...darts, { ...spot, place: darts.length, isThrown: true }]
    const allFlicks = settings.tapToThrow ? flicks : [...flicks, flick]
    const bed = hitAt(spot)
    setDarts(thrown)
    setFlicks(allFlicks)
    setSaid(`${sayBed(bed)}. ${sayWeight(howItFelt(flick))}.`)
    if (bed.kind === 'miss') {
      playSound('wall')
    }
    else {
      playThud()
      haptics.tick()
    }
    if (thrown.length < STRENGTH.warmUpThrows)
      return
    if (allFlicks.length > 0)
      changeSettings({ strength: strengthFrom(allFlicks) })
    game.change(save => save.warmedUp ? save : { ...save, warmedUp: true })
  }

  const { aim, isHeld, nudgeBy, pad } = useSight({ isLeftHanded: settings.leftHanded, onFlick: settings.tapToThrow ? undefined : throwOne })
  const bar = useBar(settings.tapToThrow && canThrow)
  const tapThrow = () => throwOne(aim, flickFromBar(bar.read(), Math.random))
  useThrowKeys({ onArrow: nudgeBy, onSpace: settings.tapToThrow ? tapThrow : undefined })

  return (
    <Screen onBack={onBack}>
      <h1 className={`big-words shrink-0 px-5 pb-2 text-[1.5625rem] leading-[1.1] ${isThrowing ? TWO_LINES : ''}`} style={{ paddingTop: 'calc(var(--safe-top) + 1.125rem)' }}>
        {isThrowing ? TO_GO[darts.length] : 'One finger, two moves'}
      </h1>
      <main className="pointer-events-none relative flex min-h-0 flex-1 flex-col">
        {canThrow
          ? <div role="application" aria-label="Throwing area. Arrow keys move the sight." tabIndex={0} className="pointer-events-auto absolute inset-0 touch-none -outline-offset-4" {...pad} />
          : null}
        <div className="relative min-h-0 flex-1">
          <ThrowingBoard className="h-full w-full" board={PLAIN_BOARD} darts={darts} set={set} isMarked={settings.markRedBeds} aim={isDone ? null : aim} isHeld={isHeld} />
        </div>
        {isThrowing
          ? (
              <div className="relative shrink-0 px-5 pb-2">
                <p className="big-words flex h-[3.75rem] items-center justify-center text-center text-xl text-gold" role="status">{said}</p>
                <div className={canThrow ? '' : 'invisible'}>
                  {settings.tapToThrow ? <TapToThrow bar={bar} isReady={canThrow} onThrow={tapThrow} /> : <FlickArrow className="h-[4.5rem] short:h-12" />}
                </div>
              </div>
            )
          : <ShowHow isTapping={settings.tapToThrow} />}
      </main>
      {isThrowing && !isDone
        ? (
            <div className="flex h-[5.5rem] shrink-0 items-center justify-between gap-4 px-5">
              <p className="text-base text-soft">Can’t get on with flicking? Tap instead.</p>
              <div className="w-40 shrink-0"><ThrowChoice /></div>
            </div>
          )
        : (
            <ScreenActions>
              <button type="button" className="btn btn-primary btn-main w-full" onClick={isDone ? next.onPress : () => setThrowing(true)}>{isDone ? next.label : 'Throw three to warm up'}</button>
            </ScreenActions>
          )}
    </Screen>
  )
}
