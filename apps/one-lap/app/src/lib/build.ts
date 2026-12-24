/**
 * Development, tests and the offline playtest build. A live build folds this to false and drops whatever is behind it,
 * and vite.config.ts fails the build if any is left.
 */
export const isMockBuild = import.meta.env.VITE_DATA_MODE !== 'live'
