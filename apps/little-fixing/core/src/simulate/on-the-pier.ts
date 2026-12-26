import type { GameId, Save, Village } from '../rules/types'
import type { Errand } from './errands'
import type { Kind } from './kinds'
import { beginPond, canPlay, caseToday, dropClaw, GAMES, lowerHook, OPENS_WITH } from '../games'
import { hookedOut } from '../play/games'
import { canGo } from '../rules/jobs'

/** Somebody who has today's go on both games whenever they can get to the pier, for the fun of it. */

/** Real seconds. Three tries with a hook, or a slide along, a slide back and a long look at a claw coming up. */
const GAME_TAKES: Record<GameId, number> = { 'hook-a-duck': 25, 'claw': 20 }

/** They hold the water, and always go for whatever is nearest the chute. */
const PLAYS: Record<GameId, (village: Village, save: Save) => Save> = {
  'hook-a-duck': (village, save) => hookedOut(village, save, lowerHook(beginPond(village, save, true))).save,
  'claw': (village, save) => {
    const things = caseToday(village, save)
    const nearest = things.filter(({ prize }) => prize).reduce((best, thing) => thing.across + thing.back < best.across + best.back ? thing : best)
    return dropClaw(village, save, things, nearest).save
  },
}

export function gamesToPlay(village: Village, save: Save, { hasAGo }: Kind): Errand[] {
  if (!hasAGo || !canGo(save, 'pier'))
    return []
  return GAMES.filter(game => canPlay(village, save, game)).map(game => ({ at: `part-${OPENS_WITH[game]}`, seconds: GAME_TAKES[game], act: now => PLAYS[game](village, now) }))
}
