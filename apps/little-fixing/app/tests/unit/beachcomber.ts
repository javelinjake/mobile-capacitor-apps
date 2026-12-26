import type { RoomId, Save } from '@ld/little-fixing-core'
import type { Session } from '@/game/session'
import { afterWinding, beachRules, beachWound, canGo, canSort, isTideOut, lyingAt, lyingOn, onTheBelt } from '@ld/little-fixing-core'

/** They are not down there every day: every other morning, and never after dinner time. */
const EVERY = 2
const NOON = 12 * 60

/** Every bit in the tub it goes in, and the spool on to the rack. */
export const sortTen = (session: Session) => session.act(before => afterWinding(beachWound(before, onTheBelt(before).map(({ tub }) => tub)).save))

/** Goes along the beach on the way to the day, some mornings, and to Dov’s tubs when there is enough to sort. */
export function createBeachcomber(session: Session, { goTo, goToThing, deal }: { goTo: (room: RoomId) => void, goToThing: (room: RoomId, id: string) => void, deal: () => void }) {
  const save = (): Save => session.getShown().save
  let lastWent = 0
  const isAMorningForIt = (now: Save) => now.day % EVERY === 0 && now.day !== lastWent && now.minute < NOON && isTideOut(now) && canGo(now, 'street')

  /** Picks up everything there is. It taps what it can see, as you would. */
  function goAlongTheSand() {
    lastWent = save().day
    goTo('tideline')
    for (let spot = 0; spot < beachRules.tideline.spots; spot++) {
      if (lyingAt(save(), 'tideline', spot)) {
        goToThing('tideline', `tide-${spot}`)
        deal()
      }
    }
    if (save().day === lastWent && lyingOn(save(), 'tideline').length > 0)
      throw new Error('Went all along the beach, and left something on it')
  }

  return {
    /** True when that is what it did with itself. */
    goAlong(): boolean {
      const now = save()
      if (canSort(now) && canGo(now, 'harbour')) {
        goToThing('chandlery', 'sorting-tubs')
        deal()
        return true
      }
      if (!isAMorningForIt(now))
        return false
      goAlongTheSand()
      return true
    },
  }
}
