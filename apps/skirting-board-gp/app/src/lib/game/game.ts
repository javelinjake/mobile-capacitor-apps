import { createKeyValueStorage } from '@ld/native'
import { DEFAULT_BALANCE, DEFAULT_CAREER } from '@ld/skirting-board-gp-core'
import { renderNow, wallNow } from '../clock'
import { GameSession } from './session'
import { createSaveStore } from './store'

export const BALANCE = DEFAULT_BALANCE
export const CAREER = DEFAULT_CAREER

/** The one game on this device. Preferences storage: UserDefaults / SharedPreferences natively, localStorage on the web. */
export const game = new GameSession({
  balance: BALANCE,
  career: CAREER,
  store: createSaveStore(createKeyValueStorage('sbgp'), BALANCE),
  clocks: { steady: renderNow, wall: wallNow },
})
