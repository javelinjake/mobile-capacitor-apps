import { Icon } from '@/components/Icon'
import { ScreenHeader } from '@/components/ScreenHeader'

const TIPS = [
  'Get down low and look at the car from the side.',
  'Fit the whole car in, and hold the phone level.',
  'A plain floor and wall behind it work best.',
]

/** What a good photo looks like. */
function Example() {
  return (
    <svg viewBox="0 0 240 130" className="h-full w-full" role="img" aria-label="A car side on, filling the photo, with a plain wall behind it">
      <rect width="240" height="130" rx="8" fill="#d9e2ea" />
      <path d="M0 96h240v26a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8Z" fill="#b9a88f" />
      <path d="M34 88V66h40l22-24h56l18 24h38v22Z" fill="#e2362f" />
      <path d="M86 64l15-16h20v16ZM127 48h20l12 16h-32Z" fill="#9fd3f2" />
      <path d="M34 78h174v10H34Z" fill="#f4f4f0" />
      {[74, 170].map(x => (
        <g key={x}>
          <circle cx={x} cy="92" r="17" fill="#1f2024" />
          <circle cx={x} cy="92" r="8" fill="#d9dee3" />
          <circle cx={x} cy="92" r="20" fill="none" stroke="#19c6e6" strokeWidth="3" />
        </g>
      ))}
      <rect x="27" y="35" width="188" height="77" rx="4" fill="none" stroke="#ffd21f" strokeWidth="3" />
    </svg>
  )
}

/** Before there is a photo: what to do, and the two ways to get one. */
export function PhotoStart({ busy, onTake, onPick }: { busy: boolean, onTake: () => void, onPick: () => void }) {
  return (
    <>
      <ScreenHeader title="Your own car" back="/starter" />
      <div className="mx-auto grid min-h-0 w-full max-w-4xl flex-1 grid-cols-2 items-center gap-5 px-4 pb-3">
        <div className="panel h-full max-h-80 min-h-0 p-3"><Example /></div>
        <div className="flex min-h-0 flex-col gap-3">
          <p className="text-base font-bold">Built a car out of real bricks? Take a photo, and drive it here.</p>
          <ul className="list-disc space-y-1 pl-5 text-sm font-semibold opacity-90">
            {TIPS.map(tip => <li key={tip}>{tip}</li>)}
          </ul>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-go flex flex-1 items-center justify-center gap-2 !px-4 whitespace-nowrap" disabled={busy} onClick={onTake}>
              <Icon name="camera" />
              Take a photo
            </button>
            <button type="button" className="btn-nav" disabled={busy} onClick={onPick}>Choose one</button>
          </div>
          <p className="text-xs font-semibold opacity-75">Your photo stays on this phone. It is not kept or sent anywhere.</p>
        </div>
      </div>
    </>
  )
}
