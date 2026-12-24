import { placeAt } from '@ld/the-queue-core'
import { useNavigate } from 'react-router'
import { MoreIcon } from '@/components/icons'
import { useQueue } from '@/lib/game/game'
import { WHERE_IT_GOES } from '@/lib/places'

/** Where the queue has got to, which opens the whole way round. */
export function PlaceBar() {
  const navigate = useNavigate()
  const place = useQueue(queue => queue.place)
  return (
    <div className="flex min-h-13 items-center justify-between gap-3 pb-1.5">
      <button type="button" data-press className="-ml-2 flex min-h-11 min-w-0 items-center gap-1.5 rounded-field px-2 text-left text-xl font-black leading-[1.1]" onClick={() => void navigate(WHERE_IT_GOES)}>
        {placeAt(place).name}
        <MoreIcon />
      </button>
    </div>
  )
}
