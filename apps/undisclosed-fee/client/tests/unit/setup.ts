import { seedContent } from '@ld/undisclosed-fee-content'
import { football } from '@ld/undisclosed-fee-core/editions/football'
import { beforeAll } from 'vitest'
import { setupClient } from '../../src/config/client'

// The tests run the game as football: the rules and the mock are the same for every sport, and football has the
// seed with the most history behind its assertions.
setupClient({
  slug: 'undisclosed-fee',
  meta: { name: 'Undisclosed Fee', hostname: '', auth: { emailPassword: true, anonymous: true, apple: false, google: false }, capabilities: {} },
  edition: football,
  loadSeed: async () => seedContent,
})

// The specs import the mock directly, so it gets its seed here; the app gives it one through `loadMock`.
beforeAll(async () => {
  const world = await import('../../src/lib/game/mock/mock-world')
  world.setContent(seedContent)
})
