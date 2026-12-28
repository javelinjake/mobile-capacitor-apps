import { useLatePiece } from '@ld/pwa/late-piece'
import { useState } from 'react'
import { PackageSection, Sample } from '@/components/Showcase'

const afterSeconds = (seconds: number) => new Promise(resolve => setTimeout(resolve, seconds * 1000))
const Rest = () => <p className="rounded-box bg-base-200 p-4">The rest of the app, in place of the first screen.</p>

/** Pretend files. A real app gives `() => import('./the-rest')`, always the same function. */
const PIECES = {
  'Half a second': async () => {
    await afterSeconds(0.5)
    return Rest
  },
  'Six seconds': async () => {
    await afterSeconds(6)
    return Rest
  },
  'Never comes': async () => {
    await afterSeconds(1)
    throw new TypeError('Failed to fetch dynamically imported module')
  },
}
type Name = keyof typeof PIECES

function FirstScreen({ load }: { load: () => Promise<typeof Rest> }) {
  const { state, piece: Piece, misses, tryAgain } = useLatePiece(load)
  if (Piece)
    return <Piece />
  const isMissing = state === 'missing' || state === 'trying'
  return (
    <div className="flex flex-col gap-3 rounded-box bg-base-200 p-4">
      <p className="text-lg font-semibold">The app’s name, drawn at once</p>
      <p role="status">{state === 'slow' ? 'Still loading…' : null}</p>
      {isMissing
        ? (
            <>
              <p key={misses} role="alert">{misses === 0 ? 'The rest of the app did not arrive.' : `Still nothing, after ${misses} more.`}</p>
              <button type="button" className="btn btn-primary" aria-disabled={state === 'trying'} onClick={tryAgain}>Try again</button>
            </>
          )
        : null}
    </div>
  )
}

export function PwaSection() {
  const [{ name, run }, setSample] = useState<{ name: Name, run: number }>({ name: 'Half a second', run: 0 })
  return (
    <PackageSection id="pwa" title="@ld/pwa">
      <Sample name="useLatePiece" note="The first download draws a screen; the rest of the app comes in one piece after it. Nothing is said for 2.5 seconds, then a few words. If it never comes, Try again opens the page again, but only when it can be reached: stop the dev server and press it to see that.">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(PIECES) as Name[]).map(one => (
            <button key={one} type="button" className="btn btn-sm" aria-pressed={one === name} onClick={() => setSample({ name: one, run: run + 1 })}>{one}</button>
          ))}
        </div>
        <FirstScreen key={run} load={PIECES[name]} />
      </Sample>
    </PackageSection>
  )
}
