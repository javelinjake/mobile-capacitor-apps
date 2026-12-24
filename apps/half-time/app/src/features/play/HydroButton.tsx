import type { MouseEvent, PointerEvent } from 'react'
import { NUMBERS } from '@ld/half-time-core'
import { haptics } from '@/lib/haptics'
import { hydroWords, tankWords } from './play-words'

/**
 * Hold it and the reservoir runs out; let go and it stops. With "Tap instead of hold" a tap turns it on and another
 * turns it off, which is also what a screen reader or the Enter key does.
 */
export function HydroButton({ isHeld, reservoir, isTapped, onWant, className = '' }: {
  isHeld: boolean
  /** GW for a second still in the tank. */
  reservoir: number
  isTapped: boolean
  onWant: (isOn: boolean) => void
  className?: string
}) {
  const isEmpty = reservoir <= 0
  const isOn = isHeld && !isEmpty

  function press(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0)
      return
    haptics.tick()
    if (isTapped) {
      onWant(!isHeld)
      return
    }
    // The finger can slide off the button without the water stopping.
    event.currentTarget.setPointerCapture(event.pointerId)
    onWant(true)
  }

  function letGo() {
    if (!isTapped)
      onWant(false)
  }

  function click(event: MouseEvent) {
    if (event.detail === 0)
      onWant(!isHeld)
  }

  return (
    <button
      type="button"
      aria-pressed={isHeld}
      data-haptics="none"
      className={`relative flex touch-none select-none flex-col items-center justify-center gap-0.5 overflow-hidden rounded-[1.125rem] bg-tank text-night [-webkit-touch-callout:none] ${isOn ? 'scale-[0.97] outline-4 outline-filament' : ''} ${className}`}
      onPointerDown={press}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onClick={click}
      onContextMenu={event => event.preventDefault()}
    >
      <span aria-hidden="true" className={`absolute inset-0 origin-bottom ${isOn ? 'bg-flow' : 'bg-reservoir'}`} style={{ transform: `scaleY(${Math.round(reservoir / NUMBERS.RESERVOIR_SIZE * 1000) / 1000})` }} />
      <span className="relative text-[1.1875rem] font-extrabold leading-tight">{hydroWords({ isOn, isEmpty, isTapped })}</span>
      <span className="relative text-[0.9375rem] font-medium">{tankWords(reservoir)}</span>
    </button>
  )
}
