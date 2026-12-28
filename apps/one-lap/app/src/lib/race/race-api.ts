import type { RaceApi } from './race-api.types'
import { liveRaceApi } from './race.live'

/**
 * The server, or a stand-in for it in development, tests and the offline playtest build. The stand-in holds every track
 * of the season, so it is loaded only behind this compile-time check: a live build never carries it, and
 * vite.config.ts fails one that does.
 */
export const raceApi: RaceApi = import.meta.env.VITE_DATA_MODE === 'live'
  ? liveRaceApi
  : new Proxy({} as RaceApi, {
      get: (_, name: keyof RaceApi) => async (...args: unknown[]) => {
        const { mockRaceApi } = await import('./mock/race.mock')
        return (mockRaceApi[name] as (...all: unknown[]) => unknown)(...args)
      },
    })
