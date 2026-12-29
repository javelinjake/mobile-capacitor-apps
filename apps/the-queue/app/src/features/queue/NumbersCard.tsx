import { writeArrivals, writeMoney, writePeople } from '@ld/the-queue-core'
import { game, useGame, useQueue } from '@/lib/game/game'
import { sizeFor, widthInEms } from './fit-numbers'

/** How many are waiting, how fast they're joining, and what's in the tin. */
export function NumbersCard() {
  const waiting = useQueue(queue => writePeople(queue.people))
  const joining = useGame(({ save }) => writeArrivals(game.isStopped() ? 0 : save.queue.arrivals))
  const takings = useQueue(queue => writeMoney(queue.money))
  const three = [waiting, joining, takings]
  // A size down when they don't fit, and never wider than the card on a narrow phone.
  const ems = Math.ceil(three.reduce((sum, number) => sum + widthInEms(number), 0) * 10) / 10
  const fontSize = `min(${sizeFor(three)}rem, calc((100cqw - 1.5rem) / ${ems}))`
  const numbers = [{ label: 'waiting', value: waiting }, { label: 'joining', value: joining }, { label: 'takings', value: takings }]

  return (
    <dl className="@container flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-field bg-white px-3 py-1">
      {numbers.map(({ label, value }) => (
        <div key={label} className="flex flex-auto flex-col-reverse items-center">
          <dt className="text-[min(0.9375rem,6.6cqw)] font-semibold leading-[1.2]">{label}</dt>
          <dd className="flex h-[1.625rem] items-center whitespace-nowrap font-black leading-none tracking-[-0.03em]" style={{ fontSize }}>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
