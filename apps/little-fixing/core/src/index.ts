/**
 * Little Fixing's rules, maps and words. Pure TypeScript: no Phaser, React or Capacitor, and no Math.random or
 * Date.now(). `rules` knows all 60 parts; `places` and `morning` are step 1 of the build order: one room, the garden
 * and the gate handle.
 */
export * from './morning/clock'
export * from './morning/job'
export { type Line, lines, LONGEST_LINE, printerBeeps, printerRunning, printStarted } from './morning/lines'
export * from './places/looking'
export * from './places/rooms'
export * from './places/types'
export * from './rules/rules'
export * from './rules/types'
export * from './rules/village'
export * from './rules/walk'
