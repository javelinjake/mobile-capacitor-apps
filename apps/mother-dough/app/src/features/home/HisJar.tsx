import type { useHim } from '@/lib/save/game'
import { describe, lineFor, stateNow } from '@ld/mother-dough-core'
import { useEffect, useState } from 'react'
import { Jar } from '@/components/art/Jar'
import { playBlip } from '@/lib/sounds/sounds'

/** How long a line stays up. Long enough to read twice. */
const SAYS_FOR = 3200

/** Him, on his shelf. Tap him and he says something. */
export function HisJar({ save: { starter, look }, now }: { save: ReturnType<typeof useHim>, now: number }) {
  const { level, mood } = stateNow(starter, now)
  const him = starter.fridgeSince === undefined ? mood : 'fridge'
  const [taps, setTaps] = useState(0)
  const [isTalking, setTalking] = useState(false)
  const line = lineFor(him, starter.id, taps)

  useEffect(() => {
    if (!isTalking)
      return
    const quiet = setTimeout(setTalking, SAYS_FOR, false)
    return () => clearTimeout(quiet)
  }, [isTalking, taps])

  function poke() {
    playBlip()
    setTaps(taps + 1)
    setTalking(true)
  }

  return (
    <div className="relative mx-auto flex min-h-0 w-full max-w-[32rem] flex-1 flex-col justify-end">
      {/* Its room is always kept, so he doesn't move when he speaks. A small phone hasn't got any, so there it goes over him. */}
      <p role="status" className="pointer-events-none z-10 flex min-h-14 shrink-0 items-end justify-center px-5 pb-1 short:absolute short:inset-x-0 short:top-0 short:min-h-0">
        {isTalking ? <span key={taps} className="popping-in rounded-[1.125rem] bg-base-100 px-4 py-2 text-center text-lg font-extrabold">{line}</span> : null}
      </p>
      <button type="button" className="mx-auto -mb-0.5 flex min-h-0 max-h-[21.75rem] w-[15rem] max-w-full flex-1 rounded-3xl" aria-label={`${describe(starter, now).aloud}. Tap to hear from him.`} onClick={poke}>
        <span key={taps} className={`block h-full w-full ${taps > 0 ? 'wobbling' : ''}`}>
          <Jar look={look} level={level} mood={him} name={starter.name} isLively className="h-full w-full" />
        </span>
      </button>
    </div>
  )
}
