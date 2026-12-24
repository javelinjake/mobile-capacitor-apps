import type { AwayCard } from '@ld/the-queue-core'
import { placeAt, writeDuration, writeMoney, writePeople } from '@ld/the-queue-core'
import { useNavigate } from 'react-router'
import { game, useQueue } from '@/lib/game/game'
import { UNLOCK } from '@/lib/places'

function Gain({ amount, of }: { amount: string, of: string }) {
  return (
    <div className="flex flex-1 flex-col-reverse rounded-xl bg-queue px-3 py-2.5">
      <dt className="text-base font-semibold leading-[1.2]">{of}</dt>
      <dd className="text-[1.4375rem] font-black leading-[1.1]">{amount}</dd>
    </div>
  )
}

/** While you were away. It takes the place of the buttons until it has been read. */
export function AwayPanel({ away }: { away: AwayCard }) {
  const navigate = useNavigate()
  const next = useQueue(queue => placeAt(queue.place + 1).reached)

  function carryOn() {
    game.readAway()
    // Waved on, and still there: the coast has to be paid for.
    if (away.onDoorstep && game.isStopped())
      void navigate(UNLOCK)
  }

  return (
    <>
      <section className="ld-rise flex flex-col gap-3.5 rounded-[1.125rem] bg-white p-5">
        <div>
          <p className="text-[1.0625rem] font-bold leading-[1.35]">{`While you were away, ${writeDuration(away.seconds)}`}</p>
          <h1 className="pt-1 text-[2.1875rem] font-black leading-none tracking-[-0.04em]">{away.onDoorstep ? next : 'Still here, all of them'}</h1>
        </div>
        {away.onDoorstep ? <p className="text-[1.1875rem] font-medium leading-[1.4]">And stopped. Nobody wants to go first, so they’re waiting for you.</p> : null}
        <dl className="flex gap-2.5">
          <Gain amount={writePeople(away.people)} of="more people" />
          <Gain amount={writeMoney(away.money)} of="in the tin" />
        </dl>
      </section>
      <button type="button" className="btn btn-primary btn-main mt-8 w-full" onClick={carryOn}>{away.onDoorstep ? 'Wave them on' : 'Carry on'}</button>
    </>
  )
}
