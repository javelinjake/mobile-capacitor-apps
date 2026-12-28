import type { ColourId, Loop } from '@ld/one-lap-core'
import type { Steering } from '@/lib/settings'
import { Screen, ScreenActions } from '@/components/Screen'
import { RoadStill } from './RoadStill'
import { TurnArrow } from './ThumbHints'

/** Teaches two thumbs once. The lap that follows has the arrows over it until its first corner. */
export function HowToSteer({ loop, colour, steering, onBack, onDone }: { loop: Loop, colour: ColourId, steering: Steering, onBack: () => void, onDone: () => void }) {
  const isSlide = steering === 'slide'
  return (
    <Screen onBack={onBack}>
      <main className="flex min-h-0 flex-1 flex-col">
        <div className="relative min-h-0 flex-1">
          <RoadStill loop={loop} colour={colour} />
          <div className="absolute left-4.5 right-16 max-w-xs rounded-field bg-you px-4 py-3.5 text-tarmac" style={{ top: 'calc(1.125rem + var(--safe-top))' }}>
            <h1 className="font-race text-[2.375rem] font-extrabold leading-none short:text-3xl">{isSlide ? 'Slide a thumb to turn' : 'Hold a side to turn'}</h1>
            <p className="mt-0.5 text-lg font-semibold leading-snug">{isSlide ? 'Lift it to straighten up.' : 'Let go to straighten up.'}</p>
          </div>
        </div>
        <div className="shrink-0 px-4.5 pt-7 text-center short:pt-4">
          <div className="grid grid-cols-2">
            {(['left', 'right'] as const).map(way => (
              <div key={way} className={`flex flex-col items-center gap-5 pb-4 short:gap-2 ${way === 'left' ? 'border-r-4 border-dashed border-line' : ''}`}>
                <TurnArrow way={way} className="h-24 text-you short:h-16" />
                <p className="text-xl font-bold">{isSlide ? `Slide ${way}` : `${way === 'left' ? 'Left' : 'Right'} thumb`}</p>
              </div>
            ))}
          </div>
          <p className="mx-auto max-w-sm py-3 text-[1.0625rem] leading-snug">The car keeps its own speed. Run wide onto the sand and you’ll crawl.</p>
        </div>
      </main>
      <ScreenActions>
        <button type="button" className="btn btn-primary btn-go" onClick={onDone}>Got it</button>
      </ScreenActions>
    </Screen>
  )
}
