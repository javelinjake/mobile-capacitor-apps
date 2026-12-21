import type { BootView } from '@ld/roomsnug-core'
import type { BotBrain } from './types'
import { cellsAt } from '@ld/roomsnug-core'
import { firstFit, rotate, takenBy } from '@ld/utils/grid/shapes'

export const BOOT_BOT = {
  placeMs: [2_500, 9_000],
} as const

/**
 * A pretend player turns the item a random way and drops it in the lowest spot it fits, which is not always clever.
 * When it fits nowhere, the item is left on the drive.
 */
export const bootBrain: BotBrain<BootView> = ({ game, view, me, playing, rng }) => {
  const job = game.yourJob
  if (!playing || game.phase !== 'pack' || !job || game.placed.includes(me))
    return null
  const boot = game.boots.find(entry => entry.id === job.bootId)
  if (!boot)
    return null
  const taken = takenBy(boot.packed.map(item => cellsAt(item.cells, item.position)))
  const turns = rng.shuffle([0, 1, 2, 3])
  const choice = turns.map(rotation => ({ rotation, spot: firstFit(rotate(job.item.cells, rotation), game.grid, taken) })).find(entry => entry.spot)
  if (!choice?.spot)
    return null
  const { rotation, spot } = choice
  return {
    key: `boot:${view.gamesPlayed}:${game.pass}`,
    waitMs: BOOT_BOT.placeMs,
    message: () => ({ t: 'boot.place', pass: game.pass, bootId: job.bootId, rotation, ...spot }),
  }
}
