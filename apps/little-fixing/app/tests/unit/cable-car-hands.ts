import type { Session } from '@/game/session'
import { highSide } from '@ld/little-fixing-core'

interface Around {
  until: (isIt: () => boolean, seconds: number) => unknown
  deal: () => void
}

/** In the cable car, stepping to the high side of it whenever it tips, until you are out. */
export function rideOut(session: Session, { until, deal }: Around) {
  for (let step = 0; step < 400 && session.cableCar.isOn; step++) {
    const { trip } = session.cableCar
    session.hold('robot', trip && highSide(trip.ride))
    until(() => session.getShown().line !== null, 0.1)
    if (session.getShown().line)
      deal()
  }
  session.hold('robot', null)
}
