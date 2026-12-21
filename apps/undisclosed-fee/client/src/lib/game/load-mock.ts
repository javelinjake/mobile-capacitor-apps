import { clientSetup } from '../../config/client'

type Mock = typeof import('./mock/game.mock') & typeof import('./mock/mock-world')

let loaded: Promise<Mock> | null = null

/**
 * The in-browser mock with the app's seed content in it. Call it only behind a check of `VITE_DATA_MODE` that the
 * build can see through, so a live build drops the mock; the app passes no seed in a live build either.
 */
export function loadMock(): Promise<Mock> {
  loaded ??= (async () => {
    const { loadSeed } = clientSetup()
    if (!loadSeed)
      throw new Error('This build has no seed content: mock mode needs `loadSeed` in startClient().')
    const [seed, game, world] = await Promise.all([loadSeed(), import('./mock/game.mock'), import('./mock/mock-world')])
    world.setContent(seed)
    return { ...game, ...world }
  })()
  return loaded
}
