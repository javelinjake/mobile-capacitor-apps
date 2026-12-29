import { useAppState } from '@ld/native/react'
import { ENDING } from '@ld/the-queue-core'
import { useEffect, useRef, useState } from 'react'
import { Screen } from '@/components/Screen'
import { game } from '@/lib/game/game'
import { useLessMovement } from '@/lib/less-movement'
import { useWait } from '@/lib/use-wait'
import { CREDITS } from './credits'
import { VIEW, WALK, WholeQueue } from './WholeQueue'

/** How far along the picture has to slide to put this in the middle of the screen, as a share of all of it. */
const inTheMiddle = (x: number) => `translateX(${-Math.min(WALK - VIEW, Math.max(0, x - VIEW / 2)) / WALK * 100}%)`
const THE_DOOR = inTheMiddle(0)
const THE_BACK = inTheMiddle(WALK)

/** A slow walk from the door to the back. Closing the app keeps their place, and it waits while the app's away. */
function Walk() {
  const strip = useRef<HTMLDivElement>(null)
  const { isActive } = useAppState()
  useEffect(() => {
    if (!isActive || !strip.current)
      return
    const duration = ENDING.credits * 1000
    const walk = strip.current.animate([{ transform: THE_DOOR }, { transform: THE_BACK }], { duration, fill: 'forwards' })
    walk.currentTime = game.getView().save.walked * duration
    walk.onfinish = () => game.goOn('credits', 'after')
    const keepPlace = () => game.setWalked(Number(walk.currentTime) / duration)
    const saving = setInterval(keepPlace, 1000)
    return () => {
      clearInterval(saving)
      keepPlace()
      walk.onfinish = null
      walk.cancel()
    }
  }, [isActive])
  return <WholeQueue ref={strip} />
}

/** With less movement it's the same walk in seven stops, and nothing slides. */
function Stops() {
  const [stop, setStop] = useState(() => Math.min(CREDITS.length - 1, Math.floor(game.getView().save.walked * CREDITS.length)))
  useWait(ENDING.credits / CREDITS.length, () => {
    if (stop === CREDITS.length - 1) {
      game.goOn('credits', 'after')
      return
    }
    game.setWalked((stop + 1) / CREDITS.length)
    setStop(stop + 1)
  }, stop)
  return <WholeQueue style={{ transform: inTheMiddle(CREDITS[stop]!.x) }} />
}

export function CreditsScreen() {
  const standsStill = useLessMovement()
  return (
    <Screen>
      <main className="relative min-h-0 flex-1 overflow-hidden">{standsStill ? <Stops /> : <Walk />}</main>
    </Screen>
  )
}
