import { mockPersistence } from '@ld/offline'

/**
 * Where mock mode keeps its sign-in and data: sessionStorage for tests and Lighthouse, localStorage in the offline
 * playtest build (`VITE_MOCK_PERSIST=1`), so what was made survives the app being closed. `isPlaytestBuild` is for an
 * app's playtest tools in Settings (skip a day, reset the save).
 */
export const { mockStorage, isPlaytestBuild } = mockPersistence({
  dataMode: import.meta.env.VITE_DATA_MODE,
  persist: import.meta.env.VITE_MOCK_PERSIST,
})

/** Where the pretend server keeps everything (`lib/race/mock`). */
export const MOCK_WORLD_KEY = 'one-lap-mock-world'
