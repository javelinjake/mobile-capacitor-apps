import { writeArrivals, writeMoney, writePeople } from '@ld/the-queue-core'
import { useQueue } from '@/lib/game/game'
import { sizeFor } from './fit-numbers'

/** How many are waiting, how fast they're joining, and what's in the tin. */
export function NumbersCard() {
  const waiting = useQueue(queue => writePeople(queue.people))
  const joining = useQueue(queue => writeArrivals(queue.arrivals))
  const takings = useQueue(queue => writeMoney(queue.money))
  const size = sizeFor([waiting, joining, takings])
  const numbers = [{ label: 'waiting', value: waiting }, { label: 'joining', value: joining }, { label: 'takings', value: takings }]

  return (
    <dl className="flex min-h-14 min-w-0 flex-1 items-center justify-between gap-1 rounded-field bg-white px-3 py-1">
      {numbers.map(({ label, value }) => (
        <div key={label} className="flex min-w-[4.75rem] flex-col-reverse items-center">
          <dt className="text-[0.9375rem] font-semibold leading-[1.2]">{label}</dt>
          <dd className="flex h-[1.625rem] items-center whitespace-nowrap font-black leading-none tracking-[-0.03em]" style={{ fontSize: `${size}rem` }}>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
