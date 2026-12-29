import { createKeyValueStorage } from '@ld/native'
import { prefs } from '@/lib/prefs'
import { Festival } from './festival'
import { createSaveStore } from './store'

/** The one game on this phone. Preferences storage: UserDefaults and SharedPreferences natively, localStorage on the web. */
export const festival = new Festival({
  store: createSaveStore(createKeyValueStorage('mudfest')),
  newSeed: () => crypto.getRandomValues(new Uint32Array(1))[0]!,
  stopForSigns: () => prefs.get().stopForSigns,
})
