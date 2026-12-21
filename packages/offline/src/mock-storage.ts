/** What a build says about its mock backend: `VITE_DATA_MODE` and `VITE_MOCK_PERSIST`, passed in by the app. */
export interface MockBuildEnv {
  dataMode?: string
  persist?: string
}

export interface MockPersistence {
  /** Where the mock backend keeps its sign-in and save. Read on each call, so tests can swap the globals. */
  mockStorage: () => Storage
  /** An offline playtest build: mock data kept between launches. An app may show playtest tools in Settings. */
  isPlaytestBuild: boolean
}

/**
 * Where mock mode keeps its data. Tests and Lighthouse use sessionStorage, so every run starts empty. A playtest build
 * (`VITE_MOCK_PERSIST=1`: offline, on a phone) uses localStorage, so the save survives the app being closed. Mock mode
 * only: a live build keeps nothing of the game on the device. The app passes its own env, so the values stay
 * compile-time constants:
 *
 * `export const { mockStorage, isPlaytestBuild } = mockPersistence({ dataMode: import.meta.env.VITE_DATA_MODE, persist: import.meta.env.VITE_MOCK_PERSIST })`
 */
export function mockPersistence(env: MockBuildEnv): MockPersistence {
  const persist = env.persist === '1'
  return {
    mockStorage: () => (persist ? globalThis.localStorage : globalThis.sessionStorage),
    isPlaytestBuild: env.dataMode === 'mock' && persist,
  }
}
