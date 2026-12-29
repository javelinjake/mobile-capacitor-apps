import type { Save } from '@ld/mudfest-core'
import type { SnapshotStorage, SnapshotStore } from '@ld/offline'
import { packSave, readSave } from '@ld/mudfest-core'
import { createSnapshotStore } from '@ld/offline'

/**
 * The save on this phone, whole: the weekend being played, mud and all, and everything won before it. Two alternating
 * copies with a checksum, so a write cut short leaves the last good one.
 */
export function createSaveStore(storage: SnapshotStorage): SnapshotStore<Save> {
  return createSnapshotStore<Save>({
    storage,
    key: 'save',
    encode: packSave,
    decode: (raw) => {
      const read = readSave(raw)
      return read.ok ? { ok: true, value: read.save } : { ok: false, reason: read.reason }
    },
  })
}
