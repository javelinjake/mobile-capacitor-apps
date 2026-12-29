import type { JobId } from '@ld/flea-market-core'
import type { ReactNode } from 'react'
import { BackIcon } from '@/components/icons'
import { COLUMN, Screen } from '@/components/Screen'
import { Scroller } from '@/components/Scroller'
import { useSave } from '@/lib/save/game'
import { HallPicture } from './HallPicture'

interface HallFrameProps {
  onBack?: () => void
  mending?: JobId | null
  /** On the picture, not counting what is on the save: the buy screen shows the hall as it could be. */
  jobsDone?: number
  /** Under the part that scrolls. */
  actions?: ReactNode
  children: ReactNode
}

/** The hall, with a sheet of paper over the bottom of it. Home, the hall itself, the buy screen and the end are all this. */
export function HallFrame({ onBack, mending, jobsDone, actions, children }: HallFrameProps) {
  const save = useSave()
  return (
    <Screen onBack={onBack} background="bg-base-100" insetBottom={false}>
      <div className="relative min-h-[7.5rem] flex-1">
        <div className="absolute inset-x-0 -bottom-6 top-0">
          <HallPicture day={save.day} jobsDone={jobsDone ?? save.jobsDone} soldTo={save.soldTo} mending={mending} />
        </div>
        {onBack
          ? <button type="button" className="btn absolute left-3 h-12 min-h-0 w-12 bg-base-100 p-0 shadow-md" style={{ top: 'calc(var(--safe-top) + 0.75rem)' }} aria-label="Back" onClick={onBack}><BackIcon /></button>
          : null}
      </div>
      <main className="relative z-10 flex max-h-[62%] shrink-0 flex-col rounded-t-3xl bg-base-100 short:max-h-[68%]">
        <Scroller className={`${COLUMN} flex min-h-0 flex-1 flex-col px-[1.125rem] pb-2 pt-6 short:pt-4`}>{children}</Scroller>
        <div className={`${COLUMN} shrink-0 px-[1.125rem] pt-2`} style={{ paddingBottom: 'calc(var(--safe-bottom) + 1rem)' }}>{actions}</div>
      </main>
    </Screen>
  )
}
