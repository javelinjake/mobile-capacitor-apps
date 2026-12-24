import type { DartsId } from '../cabinet/cabinet'
import type { Game } from '../run/game'
import type { Play, Save } from './save'
import { takeHome } from '../cabinet/cabinet'
import { isOver, newGame, openTheDoor } from '../run/game'
import { newNight } from '../tonight/tonight'

/** How many of tonight’s runs are kept. Long enough for one to reach a table after a week with no signal. */
const NIGHTS_KEPT = 10

const startPlay = (save: Save, game: Game): Play => ({ game, cabinetBefore: save.cabinet })

/** Starts again from The Anchor. The run before it is gone. */
export function runStarted(save: Save, seed: number): Save {
  return { ...save, play: startPlay(save, newGame(seed, save.unlocked ? 'all' : 'free')) }
}

/** Whether there is a run to carry on with. */
export const hasRun = (save: Save) => save.play !== null && !isOver(save.play.game)

/** Writes down where the run has got to, and puts anything new in the cabinet. */
export function runPlayed(save: Save, game: Game): Save {
  if (!save.play || save.play.game === game)
    return save
  return { ...save, play: { ...save.play, game }, cabinet: takeHome(save.cabinet, game) }
}

/** Tonight’s run comes with the game, and the first one opened is free, start to finish. */
export const canPlayNight = (save: Save, date: string) => save.unlocked || save.freeNight === null || save.freeNight === date

/** The one go at a date. A second start changes nothing. */
export function nightStarted(save: Save, date: string): Save {
  if (save.nights[date] || !canPlayNight(save, date))
    return save
  const newest = Object.keys(save.nights).sort().slice(-(NIGHTS_KEPT - 1))
  const kept = Object.fromEntries(newest.map(night => [night, save.nights[night]!]))
  return {
    ...save,
    freeNight: save.freeNight ?? (save.unlocked ? null : date),
    nights: { ...kept, [date]: startPlay(save, newNight(date)) },
  }
}

export function nightPlayed(save: Save, date: string, game: Game): Save {
  const night = save.nights[date]
  if (!night || night.game === game)
    return save
  return { ...save, nights: { ...save.nights, [date]: { ...night, game } }, cabinet: takeHome(save.cabinet, game) }
}

/** Paid for. The run waiting at the door of the second pub carries on, with the mats it had. */
export function unlock(save: Save): Save {
  if (save.unlocked)
    return save
  return { ...save, unlocked: true, play: save.play && { ...save.play, game: openTheDoor(save.play.game) } }
}

/** Picks up a set of darts from the cabinet. Nothing happens for one not earned yet. */
export function dartsChosen(save: Save, darts: DartsId): Save {
  return save.cabinet.darts.includes(darts) && save.darts !== darts ? { ...save, darts } : save
}
