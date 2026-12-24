import type { Bar } from './use-bar'
import { pressAtOnce } from '@/lib/press'
import { GOOD_ZONE } from './use-bar'

/** Up, and quickly. */
export function FlickArrow({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="146 0 98 84" className={`mx-auto ${className}`} fill="none" aria-hidden="true">
      <path d="M195 76V20M174 40L195 18L216 40" className="stroke-gold" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** For somebody who can’t flick: stop the bar in the green. It scores the same as a flick would. */
export function TapToThrow({ bar, isReady, onThrow }: { bar: Bar, isReady: boolean, onThrow: () => void }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="relative h-5 overflow-hidden rounded-full bg-panel" aria-hidden="true">
        <span className="absolute inset-y-0 bg-bed-green" style={GOOD_ZONE} />
        <span ref={bar.marker} className="absolute inset-y-0 left-2 w-2.5 rounded-full bg-white" />
      </div>
      <button type="button" className="btn btn-primary btn-main pointer-events-auto min-h-[3.25rem] w-full" aria-disabled={!isReady || undefined} {...pressAtOnce(onThrow)}>Throw</button>
    </div>
  )
}
