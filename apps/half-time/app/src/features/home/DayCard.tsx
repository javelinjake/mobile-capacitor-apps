import type { Day } from '@ld/half-time-core'
import { memo } from 'react'
import { Bulbs } from '@/components/Bulbs'
import { DayPicture } from '@/components/pictures/DayPicture'

/** One of the twelve. A locked one still shows its picture and name, so people know what they would get. */
export const DayCard = memo(({ day, won, isLocked, onOpen }: { day: Day, won: number, isLocked: boolean, onOpen: (day: Day) => void }) => (
  <button
    type="button"
    data-press
    className={`flex h-full min-h-[7.625rem] w-full flex-col items-center justify-between rounded-[1.125rem] px-1.5 pb-[0.5625rem] pt-2 text-center text-night short:min-h-28 ${isLocked ? 'border-3 border-dashed border-locked-edge bg-locked' : 'bg-white'}`}
    onClick={() => onOpen(day)}
  >
    <DayPicture picture={day.picture} className="h-[2.875rem] w-[2.875rem]" />
    <span className="text-[0.9375rem] font-semibold leading-[1.15]">{day.name}</span>
    {isLocked ? <span className="sr-only">Locked</span> : <Bulbs won={won} width={18} />}
  </button>
))
