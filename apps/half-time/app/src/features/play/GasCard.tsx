import type { PointerEvent } from 'react'
import { NUMBERS } from '@ld/half-time-core'
import { memo, useRef } from 'react'
import { oneDecimal } from '@/lib/words'
import { gasWords } from './play-words'

/** Half the thumb, in px. The bar runs from the middle of the thumb at one end to the middle of it at the other. */
const THUMB = 22
const RANGE = NUMBERS.GAS_MOST - NUMBERS.GAS_LEAST

/** Where an amount of gas is along the bar, in CSS. */
function placeOf(gigawatts: number): string {
  const share = Math.round((gigawatts - NUMBERS.GAS_LEAST) / RANGE * 1000) / 1000
  return `calc(${THUMB}px + (100% - ${THUMB * 2}px) * ${share})`
}

function toTenth(gigawatts: number): number {
  return Math.round(Math.min(NUMBERS.GAS_MOST, Math.max(NUMBERS.GAS_LEAST, gigawatts)) * 10) / 10
}

/**
 * Gas is asked for with the thumb and arrives with the red bar, a tenth of a GW a second. The bar chasing the thumb is
 * the lesson. A drag anywhere along it works; the slider underneath is for keys and screen readers.
 */
export const GasCard = memo(({ making, wanted, onWant }: { making: number, wanted: number, onWant: (gigawatts: number) => void }) => {
  /** How far the finger landed from the middle of the thumb, so picking it up does not move it. */
  const grip = useRef<number | null>(null)

  function gasAt(event: PointerEvent<HTMLElement>): number {
    const { left, width } = event.currentTarget.getBoundingClientRect()
    return NUMBERS.GAS_LEAST + (event.clientX - left - THUMB) / (width - THUMB * 2) * RANGE
  }

  function grab(event: PointerEvent<HTMLElement>) {
    if (event.button !== 0)
      return
    event.currentTarget.setPointerCapture(event.pointerId)
    const { width } = event.currentTarget.getBoundingClientRect()
    const thumbReach = THUMB / (width - THUMB * 2) * RANGE
    const off = gasAt(event) - wanted
    grip.current = Math.abs(off) <= thumbReach ? off : 0
    onWant(toTenth(gasAt(event) - grip.current))
  }

  function drag(event: PointerEvent<HTMLElement>) {
    if (grip.current !== null)
      onWant(toTenth(gasAt(event) - grip.current))
  }

  function letGo() {
    grip.current = null
  }

  return (
    <section className="rounded-[1.125rem] bg-white px-3.5 pb-3 pt-2.5 text-night short:pb-1.5 short:pt-2">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold">Gas</h2>
        <p className="text-base font-semibold">{gasWords(making, wanted)}</p>
      </div>
      <div className="relative mt-0.5 h-11 cursor-pointer touch-none select-none rounded-full has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-night" onPointerDown={grab} onPointerMove={drag} onPointerUp={letGo} onPointerCancel={letGo}>
        <input
          type="range"
          aria-label="Gas"
          aria-valuetext={`${oneDecimal(wanted)} gigawatts`}
          className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
          min={NUMBERS.GAS_LEAST}
          max={NUMBERS.GAS_MOST}
          step={0.1}
          value={wanted}
          onChange={event => onWant(toTenth(Number(event.target.value)))}
        />
        <div aria-hidden="true" className="absolute inset-x-0 top-3.5 h-4 overflow-hidden rounded-full bg-track">
          <div className="h-full rounded-full bg-alarm" style={{ width: placeOf(making) }} />
        </div>
        <div aria-hidden="true" className="absolute top-0 flex h-11 w-11 -translate-x-1/2 items-center justify-center gap-[7px] rounded-full border-6 border-night bg-white" style={{ left: placeOf(wanted) }}>
          <span className="h-3 w-[3px] rounded-full bg-night" />
          <span className="h-3 w-[3px] rounded-full bg-night" />
        </div>
      </div>
    </section>
  )
})
