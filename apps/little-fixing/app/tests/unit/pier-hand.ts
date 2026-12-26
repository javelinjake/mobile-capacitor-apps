import type { GameId, Save } from '@ld/little-fixing-core'
import type { Session } from '@/game/session'
import { beginPond, canPlay, caseToday, dropClaw, GAMES, holdWater, hookedOut, lowerHook, moveWater, OPENS_WITH, ROOM_OF, toldAfter, triesLeft, village } from '@ld/little-fixing-core'

/** One frame of a phone that draws sixty in a second. */
const FRAME = 1000 / 60

/**
 * Has a go on the two games on the pier, the way their pages do. Every other time it holds the water. The rest of the time
 * it lowers the hook whenever it feels like it, so it wins some and it misses some.
 */
export function createPierHand(session: Session) {
  const save = () => session.getShown().save
  /** How many goes it has had on each. */
  const played: Record<GameId, number> = { 'hook-a-duck': 0, 'claw': 0 }

  function hookADuck() {
    const isPatient = played['hook-a-duck']++ % 2 === 0
    let pond = beginPond(village, save(), isPatient)
    while (pond.caught === null && triesLeft(village, save(), 'hook-a-duck') > 0) {
      const { misses } = pond
      pond = lowerHook(pond)
      while (pond.caught === null && (pond.hook !== 'up' || pond.misses === misses))
        pond = moveWater(pond, FRAME)
      session.act(before => hookedOut(village, before, pond), true)
      // Bored of waiting, it stops the water for its last try.
      if (triesLeft(village, save(), 'hook-a-duck') === 1)
        pond = holdWater(pond)
    }
    session.act(before => toldAfter(village, before, 'hook-a-duck', pond.caught === null ? null : pond.ducks[pond.caught]!.prize))
  }

  /** Over the middle of the first thing that is not the bear. */
  function dropTheClaw() {
    played.claw++
    const things = caseToday(village, save())
    const wanted = things.find(({ prize }) => prize)!
    const { came } = dropClaw(village, save(), things, wanted)
    session.act(before => ({ save: dropClaw(village, before, things, wanted).save, says: [] }), true)
    session.act(before => toldAfter(village, before, 'claw', came === 'won' ? wanted.prize : null))
  }

  /** The one it is in the same place as, if it has not had today's go. */
  const toPlayHere = (now: Save): GameId | undefined => GAMES.find(game => ROOM_OF[OPENS_WITH[game]] === session.getShown().room && canPlay(village, now, game))

  return { played, hookADuck, dropTheClaw, toPlayHere }
}
