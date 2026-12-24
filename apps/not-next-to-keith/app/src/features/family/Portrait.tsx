import type { Relative } from '@ld/not-next-to-keith-core'
import { FacePicture } from '@/components/faces/Face'

interface PortraitProps {
  relative: Relative
  hasMet: boolean
  isChosen: boolean
  onChoose: () => void
}

/** A framed relative, or a question mark until they have been at a finished wedding. */
export function Portrait({ relative, hasMet, isChosen, onChoose }: PortraitProps) {
  if (!hasMet) {
    return (
      <div className="flex flex-col items-center gap-1">
        <span className="flex aspect-[78/82] w-full items-center justify-center rounded-md border-[5px] border-light-marquee text-3xl text-mint" aria-hidden="true">?</span>
        <span className="whitespace-nowrap text-[clamp(0.8125rem,3.9vw,0.9375rem)] font-bold leading-tight">Not met</span>
      </div>
    )
  }
  return (
    <button type="button" data-press aria-pressed={isChosen} className="flex w-full flex-col items-center gap-1" onClick={onChoose}>
      <span className={`flex aspect-[78/82] w-full items-center justify-center overflow-hidden rounded-md border-[5px] bg-tablecloth ${isChosen ? 'border-candle' : 'border-frame'}`}>
        <FacePicture person={relative.id} size={54} />
      </span>
      <span className="text-[0.9375rem] font-bold leading-tight">{relative.name}</span>
    </button>
  )
}
