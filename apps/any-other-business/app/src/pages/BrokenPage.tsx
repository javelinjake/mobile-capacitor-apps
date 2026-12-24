import { useEffect } from 'react'
import { useRouteError } from 'react-router'
import { Portrait } from '@/components/birds/Portrait'
import { Screen, ScreenBody } from '@/components/Screen'
import { TITLE } from '@/lib/places'
import { telemetry } from '@/lib/services/telemetry'

/**
 * Loads the game again rather than only changing screen. If a page’s code didn’t arrive, the browser remembers that it
 * failed and won’t ask again until then. Every change is already saved.
 */
function openAgain() {
  window.location.replace(TITLE)
}

/** A screen that could not be drawn. The save is untouched, so home is the way out. */
export function BrokenPage() {
  const error = useRouteError()
  useEffect(() => telemetry.captureError(error), [error])

  return (
    <Screen>
      <ScreenBody className="items-center justify-center gap-4 text-center">
        <Portrait id="rook" className="h-32 w-40 rounded-2xl bg-sky" />
        <h1 className="font-display text-[1.75rem] leading-tight">Point of order</h1>
        <p className="max-w-xs text-lg leading-snug">Something’s gone wrong with this page. Your council is safe.</p>
        <button type="button" className="btn btn-primary btn-main px-8" onClick={openAgain}>Back to the hall</button>
      </ScreenBody>
    </Screen>
  )
}
