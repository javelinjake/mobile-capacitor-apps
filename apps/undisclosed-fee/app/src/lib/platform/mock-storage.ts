import { mockPersistence } from '@ld/offline'

/**
 * Where mock mode keeps its sign-in and game: sessionStorage for tests and Lighthouse, localStorage in the offline
 * playtest build (`VITE_MOCK_PERSIST=1`), so the save survives the app being closed. `isPlaytestBuild` shows the
 * playtest tools in Settings.
 */
export const { mockStorage, isPlaytestBuild } = mockPersistence({
  dataMode: import.meta.env.VITE_DATA_MODE,
  persist: import.meta.env.VITE_MOCK_PERSIST,
})
