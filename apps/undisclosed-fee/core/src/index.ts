/**
 * Undisclosed Fee game rules. Pure TypeScript: no React, Capacitor or Payload, and no Math.random or Date.now().
 * The app uses it for previews and the mock, the api for outcomes, so the numbers always match.
 *
 * A sport is an edition (`edition.ts`). The editions are not exported from here: import one by its own path,
 * `@ld/undisclosed-fee-core/editions/football`.
 */
export const GAME_ID = 'undisclosed-fee'

export * from './api-types'
export * from './config'
export * from './content'
export * from './day'
export * from './edition'
export * from './misses'
export * from './names'
export * from './past'
export * from './play'
export * from './story-cards'
export * from './tables'
