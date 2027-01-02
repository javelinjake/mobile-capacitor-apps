import { createKeyValueStorage } from '@ld/native'
import { renderNow, wallNow } from '../clock'
import { GameSession } from './session'
import { createSaveStore } from './store'

/** The one game on this device. Preferences storage: UserDefaults / SharedPreferences natively, localStorage on the web. */
export const game = new GameSession({
  store: createSaveStore(createKeyValueStorage('down-tools')),
  clocks: { steady: renderNow, wall: wallNow },
})
