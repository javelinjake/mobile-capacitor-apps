import type { JarRecord } from '@ld/mother-dough-core'
import type { Outbox } from '@ld/offline'
import { newIdempotencyKey } from '@ld/api-client'
import { recordOf } from '@ld/mother-dough-core'
import { createOutbox, scopeStorageKey } from '@ld/offline'
import { offlineStorage } from '@/lib/platform/storage'
import { game, readSave } from '@/lib/save/game'
import { familyApi } from './family-api'
import { getMe, onMe } from './me'
import { PROJECT } from './query'

/**
 * Copies of the jar on their way to the server, so the family can see how he is and a new phone can have him back. One
 * is written down before it is sent, so a feed with no signal gets there later. Only the newest is worth sending, so it
 * takes the place of any still waiting.
 */
const JAR = 'jar'
let outbox: Outbox | null = null
let ownerId: string | null = null

function openOutbox(): Outbox | null {
  const id = getMe()?.id ?? null
  if (id === ownerId)
    return outbox
  outbox?.dispose()
  ownerId = id
  outbox = id
    ? createOutbox({
        storage: offlineStorage,
        storageKey: scopeStorageKey('outbox', PROJECT, id),
        userId: id,
        projectId: PROJECT,
        ownsSession: () => getMe()?.id === id,
      })
    : null
  outbox?.register(JAR, (payload, item) => familyApi.keepJar(payload as JarRecord, item.id))
  return outbox
}
onMe(openOutbox)

/** The last jar written down to be sent, or taken from the server, as text. */
let last: string | null = null

async function writeDown(out: Outbox, record: JarRecord) {
  await out.ready
  const older = out.pending()
  await out.enqueue(JAR, record, newIdempotencyKey())
  await Promise.all(older.map(({ id }) => out.remove(id)))
}

let writing: Promise<void> = Promise.resolve()

async function keepCopy(record: JarRecord) {
  const out = openOutbox()
  if (!out)
    return
  // One after another, or two changes in the same moment would each miss that the other was waiting.
  writing = writing.then(() => writeDown(out, record)).catch(() => undefined)
  await writing
  await out.flush()
  // One written down while another was on its way waits for the next go.
  if (out.pending().some(({ attempts }) => attempts === 0))
    void out.flush()
}

function look() {
  const record = recordOf(readSave())
  const text = record && JSON.stringify(record)
  if (text === last)
    return
  const isFirst = last === null
  last = text
  // The first one seen is how he was when the app opened, and it has been sent.
  if (record && !isFirst)
    void keepCopy(record)
}

/** Starts watching the jar, once the save has been read. */
export function watchJar() {
  look()
  game.subscribe(look)
}

/** On opening, coming back, and finding signal again. */
export function flushJar() {
  void openOutbox()?.flush()
}

export async function forgetJar() {
  await outbox?.clear()
}
