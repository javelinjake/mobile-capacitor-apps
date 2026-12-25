import type { CarId } from '@ld/two-point-two-core'
import type { ReactNode } from 'react'
import { PitScene } from '@/components/car/Car'
import { Actions, Screen } from '@/components/Screen'

/** The end of something that was only practice: the slow stop, or the drop by itself. */
export function DoneScreen({ title, figure, words, car, onBack, children }: { title: string, figure?: ReactNode, words: string, car: CarId, onBack: () => void, children: ReactNode }) {
  return (
    <Screen onBack={onBack}>
      <div className="relative min-h-[8rem] flex-1 overflow-hidden"><PitScene car={car} label="The car, away on four wheels" /></div>
      <main className="relative flex shrink-0 flex-col gap-3 bg-pit px-5 pb-4 pt-5">
        <h1 className="text-[2rem] leading-tight">{title}</h1>
        {figure}
        <p className="text-lg leading-snug">{words}</p>
      </main>
      <Actions className="bg-pit">{children}</Actions>
    </Screen>
  )
}
