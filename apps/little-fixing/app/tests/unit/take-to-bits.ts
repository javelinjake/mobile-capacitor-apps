import type { Session } from '@/game/session'
import { apart, kerb, pulledAt, rooms, saidWhy } from '@ld/little-fixing-core'

/** For the robots: kerb day, done the way a person does it, one pull at a time. */

/** On the page: takes off the first thing with nothing on it until there is only the bit in the middle, and says what went wrong with that. */
export function takeToBits(session: Session, id: string) {
  const thing = apart.thingCalled(id)!
  const off = () => session.save.apart.off
  for (let pulls = 0; pulls < 40 && !apart.isInBits(thing, off()); pulls++) {
    const next = apart.inSight(thing, off()).find(piece => apart.isFree(thing, off(), piece.id))
    if (!next)
      throw new Error(`Stuck on ${thing.name}, with ${off().join(', ')} off`)
    session.act(before => pulledAt(before, next.id), true)
  }
  session.act(before => saidWhy(before, thing.failed.how), true)
  if (!session.save.apart.done.includes(id))
    throw new Error(`Took ${thing.name} to bits, and nothing came of it`)
  session.closePage()
}

/** Where to go for it, when there is something to pick up or something waiting on the bench. */
export function apartErrand(session: Session): { room: 'street' | 'garden' | 'bedroom', thing: string } | null {
  const { save } = session
  const door = kerb.doorOnDay(save.day)
  if (kerb.onTheKerb(save))
    return { room: door.room as 'street' | 'garden', thing: door.id }
  const { SKIP, BENCH } = apart
  if (kerb.inTheSkip(save) && rooms.street.things.find(({ id }) => id === SKIP.id)?.when?.(save))
    return { room: 'street', thing: SKIP.id }
  return kerb.onTheBench(kerb.putDown(save)).length > 0 ? { room: 'bedroom', thing: BENCH.id } : null
}
