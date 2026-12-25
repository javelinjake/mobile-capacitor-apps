import type { CarId, Parts } from '@ld/two-point-two-core'
import type { ReactNode } from 'react'
import { totalOf } from '@ld/two-point-two-core'
import { Car } from '@/components/car/Car'
import { Actions, Screen } from '@/components/Screen'
import { timeWords } from '@/lib/words'
import { PartBars } from './PartBars'

/** A stop that finished: the time, where it went, and what to do about it. Purple all over if it is the best there has been. */
export function TimeScreen({ heading, parts, bests, isBest, line, room, car, onBack, children }: {
  heading: string
  parts: Parts
  bests?: Parts
  isBest: boolean
  /** What to say about the time. */
  line: string
  /** Where there is time still to be had. */
  room?: string
  car: CarId
  onBack: () => void
  children: ReactNode
}) {
  const hasPurple = bests !== undefined && Object.entries(parts).some(([job, part]) => part <= bests[job as keyof Parts])
  return (
    <Screen onBack={onBack}>
      <main tabIndex={0} className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain focus-visible:-outline-offset-4">
        <header className={`relative shrink-0 overflow-hidden text-white ${isBest ? 'bg-best' : 'bg-tar'}`}>
          <div className="px-5 short:pb-5" style={{ paddingTop: 'calc(var(--safe-top) + 1.5rem)' }}>
            <h1 className="font-sans text-lg font-semibold">{heading}</h1>
            <p className="-ml-1 mt-1"><span className="figure block text-[min(7.25rem,30vw)] sm:text-[7.25rem] short:text-[5.5rem]">{timeWords(totalOf(parts))}</span></p>
            <p className="mt-1.5 text-xl font-bold leading-snug">{line}</p>
          </div>
          <svg viewBox="0 0 390 94" className="block w-full short:hidden" aria-hidden="true">
            <path d="M0 78H390" className={isBest ? 'stroke-white' : 'stroke-worn'} strokeWidth="4" />
            <g className="drive-off"><g transform="translate(262 48) scale(0.62)"><Car car={car} /></g></g>
          </svg>
        </header>
        <div className="flex flex-1 flex-col gap-4 px-5 pb-2 pt-5 short:pt-3">
          <PartBars parts={parts} bests={bests} />
          <p className="text-lg leading-snug">{`${hasPurple ? 'Purple bits are your best ever. ' : ''}${room ?? ''}`}</p>
        </div>
      </main>
      <Actions>{children}</Actions>
    </Screen>
  )
}
