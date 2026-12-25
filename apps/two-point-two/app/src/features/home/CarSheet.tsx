import type { CarId } from '@ld/two-point-two-core'
import { BottomSheet } from '@ld/mobile-ui'
import { CARS } from '@ld/two-point-two-core'
import { Car } from '@/components/car/Car'

/** Which car to work on. They all stop exactly as fast. */
export function CarSheet({ isOpen, car, onClose, onPick }: { isOpen: boolean, car: CarId, onClose: () => void, onPick: (car: CarId) => void }) {
  return (
    <BottomSheet open={isOpen} title="What’s coming in?" onClose={onClose}>
      <ul className="grid grid-cols-2 gap-2.5">
        {CARS.map(({ id, name }) => (
          <li key={id}>
            <button type="button" aria-pressed={id === car} className={`btn h-auto w-full flex-col gap-1 border-[3px] bg-pit px-2 pb-2.5 pt-3 text-lg ${id === car ? 'border-tar' : 'border-transparent'}`} onClick={() => onPick(id)}>
              <svg viewBox="-200 -106 400 162" className="w-full" aria-hidden="true"><Car car={id} /></svg>
              {name}
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-base">Same jack, same nuts, same clock. It’s only for looks.</p>
    </BottomSheet>
  )
}
