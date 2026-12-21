import type { GameApi } from './game-api.types'
import { liveGameApi } from './game.live'

/**
 * The game's api. Mock mode (development, tests, the offline playtest build) loads the in-browser mock, which runs the
 * same rules on the seed content; a live build never bundles it, nor the content's answers.
 */
let mock: Promise<GameApi> | null = null

function mockApi(): Promise<GameApi> {
  mock ??= import('./mock/game.mock').then(module => module.mockGameApi)
  return mock
}

const isLive = import.meta.env.VITE_DATA_MODE === 'live'

export const gameApi: GameApi = isLive
  ? liveGameApi
  : new Proxy({} as GameApi, {
      get: (_, key: keyof GameApi) => async (...args: unknown[]) => ((await mockApi())[key] as (...a: unknown[]) => unknown)(...args),
    })
