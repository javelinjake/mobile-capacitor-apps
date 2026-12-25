import type { Save } from '@ld/little-fixing-core'
import { giveTicket } from '@ld/little-fixing-core'
import { getGame, startAgain } from '@/game/game'

/** The first morning again. The ticket was for good, so it comes with you: only the village starts over. */
export async function startOver({ hasTicket }: Pick<Save, 'hasTicket'>) {
  await startAgain()
  if (hasTicket)
    getGame()?.session.act(before => ({ save: giveTicket(before), says: [] }), true)
}
