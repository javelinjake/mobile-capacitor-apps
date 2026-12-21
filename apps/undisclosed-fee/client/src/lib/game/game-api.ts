import type { GameApi } from './game-api.types'
import { liveGameApi } from './game.live'
import { loadMock } from './load-mock'

/**
 * The game's api. Mock mode (development, tests, the offline playtest build) loads the in-browser mock, which runs the
 * same rules on the seed content; a live build never bundles it, nor the content's answers.
 */
const isLive = import.meta.env.VITE_DATA_MODE === 'live'

export const gameApi: GameApi = isLive
  ? liveGameApi
  : new Proxy({} as GameApi, {
      get: (_, key: keyof GameApi) => async (...args: unknown[]) => ((await loadMock()).mockGameApi[key] as (...a: unknown[]) => unknown)(...args),
    })
