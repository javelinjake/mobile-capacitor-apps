import { createKeyValueStorage } from '@ld/native'
import { DEFAULT_BALANCE } from '@ld/skirting-board-gp-core'
import { renderNow, wallNow } from '../clock'
import { GameSession } from './session'
import { createSaveStore } from './store'

export const BALANCE = DEFAULT_BALANCE

/** The one game on this device. Preferences storage: UserDefaults / SharedPreferences natively, localStorage on the web. */
export const game = new GameSession({
  balance: BALANCE,
  store: createSaveStore(createKeyValueStorage('sbgp'), BALANCE),
  clocks: { steady: renderNow, wall: wallNow },
})
