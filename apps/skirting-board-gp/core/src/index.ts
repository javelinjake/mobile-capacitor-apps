/**
 * Skirting Board GP game rules. Pure TypeScript: no React or Capacitor, and no Math.random or Date.now(). There is no
 * server yet, so the app runs these for outcomes as well as previews; a later cloud save checks them on the server.
 */
export * from './balance'
export * from './battery'
export * from './career'
export * from './looks'
export * from './moving'
export * from './perks'
export * from './save'
export * from './settle'
export * from './state'
export * from './tap'
export * from './tour'
export * from './track'
export * from './upgrades'

export const GAME_ID = 'skirting-board-gp'
