import type { SnapshotStorage, SnapshotStore } from '@ld/offline'
import type { Balance, GameSave } from '@ld/skirting-board-gp-core'
import { createSnapshotStore } from '@ld/offline'
import { decodeSave } from '@ld/skirting-board-gp-core'

/**
 * The save on this device: two alternating copies with a checksum, so a write cut short leaves the last good one. A
 * save written by a newer build is never overwritten.
 */
export function createSaveStore(storage: SnapshotStorage, balance: Balance): SnapshotStore<GameSave> {
  return createSnapshotStore<GameSave>({
    storage,
    key: 'save',
    decode: (raw) => {
      const decoded = decodeSave(raw, balance)
      if (decoded.ok)
        return { ok: true, value: decoded.save }
      return decoded.reason === 'future'
        ? { ok: false, reason: 'future' }
        : { ok: false, reason: 'invalid', detail: decoded.problems.join('; ') }
    },
  })
}
