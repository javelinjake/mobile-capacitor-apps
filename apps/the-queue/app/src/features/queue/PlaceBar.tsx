import { placeAt, rumourHere, worth, writeTimes } from '@ld/the-queue-core'
import { useNavigate } from 'react-router'
import { MoreIcon } from '@/components/icons'
import { useQueue } from '@/lib/game/game'
import { RUMOUR, WHERE_IT_GOES } from '@/lib/places'

/** Where the queue has got to, which opens the whole way round, and what this place's rumour is worth now. */
export function PlaceBar() {
  const navigate = useNavigate()
  const place = useQueue(queue => queue.place)
  const times = useQueue(queue => rumourHere(queue) ? writeTimes(worth(queue)) : null)
  return (
    <div className="flex min-h-13 items-center justify-between gap-3 pb-1.5">
      <button type="button" data-press className="-ml-2 flex min-h-11 min-w-0 items-center gap-1.5 rounded-field px-2 text-left text-xl font-black leading-[1.1]" onClick={() => void navigate(WHERE_IT_GOES)}>
        {placeAt(place).name}
        <MoreIcon />
      </button>
      {times === null ? null : <button type="button" className="btn btn-secondary min-h-11.5 shrink-0 rounded-full px-4 text-[1.0625rem] font-extrabold shadow-none" onClick={() => void navigate(RUMOUR)}>{`Rumour ${times}×`}</button>}
    </div>
  )
}
