/**
 * Which build this is, read so Vite can fold it to a constant: in a live build the testing code below this check is
 * removed, and `devOnly` in vite.config.ts fails the build if any of it is left.
 *
 * Development, tests and the playtest APK have a pretend shop, the testing panel in Settings, and a hook for tests.
 */
export const isTestBuild = import.meta.env.VITE_DATA_MODE === 'mock' || import.meta.env.DEV
