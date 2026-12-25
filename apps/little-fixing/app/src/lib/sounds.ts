import { getPrefs, onPrefs } from './prefs'
import { sound } from './sound'

/** The Sound and Music switches work the moment they are flipped. */
function followSwitches() {
  const { hasSound, hasMusic } = getPrefs()
  sound.setSettings({ hasSound, hasMusic })
}
followSwitches()
onPrefs(followSwitches)

export { sound }
