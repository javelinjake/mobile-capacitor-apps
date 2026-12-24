/**
 * Which build this is, read so Vite can fold it to a constant: in a live build the playtest code below these checks is
 * removed, and `devOnly` in vite.config.ts fails the build if any of it is left.
 *
 * - Mock builds (development, tests, the playtest APK) have a pretend shop, advert and trial table, and a hook for tests.
 * - The playtest build (mock, kept on the phone) also shows the playtest tools in Settings.
 */
export const isMockBuild = import.meta.env.VITE_DATA_MODE === 'mock' || (import.meta.env.DEV && import.meta.env.VITE_DATA_MODE !== 'live')
export const isPlaytestBuild = import.meta.env.VITE_DATA_MODE === 'mock' && import.meta.env.VITE_MOCK_PERSIST === '1'
