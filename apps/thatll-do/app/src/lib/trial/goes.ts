import type { Outbox } from '@ld/offline'
import type { SentGo, TrialTable } from '@ld/thatll-do-core'
import { createIdbStorage, createOutbox, scopeStorageKey } from '@ld/offline'
import { thisWeek } from '@ld/thatll-do-core'
import { trialWeekNow } from '@/lib/clock'
import { game } from '@/lib/save/game'
import { ensurePlayer, knownPlayer } from './player'
import { trialApi } from './trial-api'

/**
 * Goes on their way to the table. Each is kept on the phone until the server has it, so a trial can be played with no
 * signal. The outbox belongs to one player: a new one starts empty.
 */

const PROJECT = 'thatll-do'
const GO = 'trial:go'

export const trialStorage = createIdbStorage('thatll-do-trial')

let current: { playerId: string, outbox: Outbox } | null = null
let onTable: (table: TrialTable) => void = () => {}
/** Goes the server turned down because their week was over. Told once, on the trial's own screen. */
let tooLate = 0

/** Who is told about the table that comes back with each go. */
export function whenGoLands(listener: (table: TrialTable) => void) {
  onTable = listener
}

/** How many goes came in after the table had closed, since this was last asked. */
export function takeTooLate(): number {
  const count = tooLate
  tooLate = 0
  return count
}

function outboxFor(playerId: string): Outbox {
  if (current?.playerId === playerId)
    return current.outbox
  current?.outbox.dispose()
  const outbox = createOutbox({
    storage: trialStorage,
    storageKey: scopeStorageKey('outbox', PROJECT, playerId),
    userId: playerId,
    projectId: PROJECT,
    ownsSession: () => current?.playerId === playerId,
    onDrop: () => {
      tooLate++
    },
  })
  outbox.register<SentGo>(GO, async (go, { id }) => onTable(await trialApi.sendGo(go, id)))
  current = { playerId, outbox }
  return outbox
}

/** Queues every go finished this week. One that is already queued or sent does nothing. */
export async function sendGoes() {
  const { save } = game.getView()
  if (!save.entry)
    return
  const { id } = await ensurePlayer()
  const outbox = outboxFor(id)
  const { week, goes } = thisWeek(save, trialWeekNow())
  for (const { go, seconds, lost } of goes)
    await outbox.enqueue<SentGo>(GO, { week, go, seconds, lost }, `${id}:${week}:${go}`)
  await outbox.flush()
}

/** On opening, and on coming back: anything that could not be sent before. */
export async function sendWaiting() {
  const player = await knownPlayer()
  if (player)
    await outboxFor(player.id).flush()
}

/** Leaving the table, or losing the session: nothing more is sent as this player. */
export async function dropGoes() {
  const last = current?.outbox
  current = null
  last?.dispose()
  await last?.clear()
}
