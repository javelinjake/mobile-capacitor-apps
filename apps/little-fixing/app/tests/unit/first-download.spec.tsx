import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Opening } from '@/app/Opening'

const { asked, game } = vi.hoisted(() => ({ asked: [] as string[], game: { arrive: () => {} } }))
vi.mock('@/app/the-game', () => {
  asked.push('the game')
  // Here when the test says so, and then it never finishes reading your village.
  return new Promise(resolve => void (game.arrive = () => resolve({ App: () => null, openGame: () => new Promise<never>(() => {}) })))
})
vi.mock('@/world/world', () => {
  asked.push('the world')
  return {}
})
vi.mock('@ld/native', async original => ({
  ...await original<typeof import('@ld/native')>(),
  hideSplashScreen: async () => void asked.push('the launch screen to go away'),
}))
afterEach(cleanup)

/** Every file of the game's own, by where it is. */
const files = import.meta.glob<string>('/src/**/*.{ts,tsx}', { query: '?raw', import: 'default' })
/** What a file needs before it can run: its imports, but not the ones only for types, or the ones it asks for later. */
const needs = async (file: string) => [...(await files[file]!()).matchAll(/^(?:import|export) (?!type\b)(?:[^'"]*? from )?'([^']+)'/gm)].map(([, from]) => from!)

function fileOf(from: string, name: string) {
  const path = new URL(name.replace(/^@\//, '/src/'), `file://${from}`).pathname
  return [path, `${path}.ts`, `${path}.tsx`, `${path}/index.ts`].find(file => file in files)
}

/** Everything the first download has in it, from the first file on. */
async function firstDownload() {
  const [found, packages] = [new Set<string>(), new Set<string>()]
  const queue = ['/src/main.tsx']
  for (const file of queue) {
    if (found.has(file))
      continue
    found.add(file)
    for (const name of await needs(file)) {
      if (/^[@.]\/|^\.\.\//.test(name)) {
        const next = fileOf(file, name)
        if (next)
          queue.push(next)
        else if (!name.endsWith('.css'))
          throw new Error(`${file} needs ${name}, and this test cannot find it`)
      }
      else {
        packages.add(name)
      }
    }
  }
  return { found: [...found], packages: [...packages] }
}

describe('the first download', () => {
  it('has the first screen in it and nothing of the game, so it stays small however much is added to the village', async () => {
    // 1. Set up: every file the game is made of

    // 2. Do one thing: follow the imports from the first one
    const { found, packages } = await firstDownload()

    // 3. Check: the first screen, and no rules, words, pages, art or sounds. If this fails, somebody has imported one of
    // them from a file on the way to the first screen: have it come with `the-game.ts` instead.
    expect(found).toContain('/src/app/FirstScreen.tsx')
    expect(found.filter(file => !/^\/src\/(?:main|app\/|components\/GameName|lib\/(?:prefs|feedback|the-f)\.)/.test(file))).toEqual([])
    expect(found).not.toContain('/src/app/App.tsx')
    expect(packages.filter(name => !/^(?:react|react-dom)(?:\/|$)|^@ld\/(?:native|pwa)/.test(name))).toEqual([])
  })

  it('asks for the world the moment the game’s own file is here, and not before, when it would hold the title up', async () => {
    // 1. Set up: the first screen drawn, and the game still on its way
    render(<Opening />)
    expect(screen.getByRole('heading', { level: 1 }).getAttribute('aria-label')).toBe('Little Fixing, with the F missing')
    await vi.waitFor(() => expect(asked).toContain('the game'))
    await new Promise(done => setTimeout(done, 50))
    const before = [...asked]

    // 2. Do one thing: let the game's file come
    game.arrive()
    await vi.waitFor(() => expect(asked).toHaveLength(3))

    // 3. Check: the launch screen away first, then the game, and the world without waiting for your village to be read
    expect(before).toEqual(['the launch screen to go away', 'the game'])
    expect(asked).toEqual([...before, 'the world'])
  })
})
