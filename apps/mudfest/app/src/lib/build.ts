/**
 * Which build this is, read so Vite can fold it to a constant: in a live build the playtest code below these checks is
 * removed, and `devOnly` in vite.config.ts fails the build if any of it is left.
 */
export const isMockBuild = import.meta.env.VITE_DATA_MODE === 'mock' || import.meta.env.DEV
/** The build that goes on a phone to be tried out: it has the playtest tools in Settings. */
export const isPlaytestBuild = import.meta.env.VITE_DATA_MODE === 'mock' && import.meta.env.VITE_MOCK_PERSIST === '1'
