import type { Rollup } from 'vite'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { runInNewContext } from 'node:vm'
import { filesOf, laterPieces } from '../src/later-pieces.ts'

const chunk = (fileName: string, { entry, imports = [], css = [] }: { entry?: string, imports?: string[], css?: string[] } = {}) => ({
  type: 'chunk',
  fileName,
  isDynamicEntry: entry !== undefined,
  facadeModuleId: entry ?? null,
  imports,
  viteMetadata: { importedCss: new Set(css) },
})
const bundle = Object.fromEntries([
  chunk('assets/index.js', { imports: ['assets/react.js'] }),
  chunk('assets/react.js'),
  chunk('assets/game.js', { entry: '/app/src/game.ts', imports: ['assets/react.js', 'assets/shared.js'], css: ['assets/game.css'] }),
  chunk('assets/shared.js'),
  chunk('assets/world.js', { entry: '/app/src/world.ts', imports: ['assets/shared.js', 'assets/engine.js'] }),
  chunk('assets/engine.js'),
].map(one => [one.fileName, one])) as unknown as Rollup.OutputBundle
const html = '<script type="module" src="/assets/index.js"></script><link rel="modulepreload" href="/assets/react.js">'

describe('laterPieces', () => {
  it('lists what each piece needs, once, without what the page has already', () => {
    assert.deepEqual(filesOf(bundle, ['/app/src/game.ts', '/app/src/world.ts'], html), [
      ['/assets/game.js', '/assets/game.css', '/assets/shared.js'],
      ['/assets/world.js', '/assets/engine.js'],
    ])
  })

  it('knows a piece that only passes other files on by its name', () => {
    const passesOn = { 'assets/all.js': { ...chunk('assets/all.js', { entry: '' }), facadeModuleId: null, name: 'all' } } as unknown as Rollup.OutputBundle
    assert.deepEqual(filesOf(passesOn, ['/app/src/all.ts'], html), [['/assets/all.js']])
  })

  it('fails the build when something in the first download has pulled a piece into it', () => {
    assert.throws(() => filesOf(bundle, ['/app/src/gone.ts'], html), /not a piece of its own/)
  })

  it('asks for the second piece only once the first is here, or is known not to be coming', async () => {
    const { transformIndexHtml } = laterPieces('/app', ['src/game.ts', 'src/world.ts'])
    const { handler } = transformIndexHtml as { handler: (html: string, context: { bundle: typeof bundle }) => { children: string }[] }
    const links: { href: string, rel: string, as?: string, fetchPriority: string, onload: () => void, onerror: () => void }[] = []
    const document = { createElement: () => ({}), head: { append: (link: typeof links[number]) => links.push(link) } }
    const settle = () => new Promise(resolve => setTimeout(resolve))

    runInNewContext(handler(html, { bundle })[0]!.children, { document })
    await settle()
    assert.deepEqual(links.map(({ href, rel, as, fetchPriority }) => [href, rel, as, fetchPriority]), [
      ['/assets/game.js', 'modulepreload', undefined, 'low'],
      ['/assets/game.css', 'preload', 'style', 'low'],
      ['/assets/shared.js', 'modulepreload', undefined, 'low'],
    ])

    links[0]!.onload()
    links[1]!.onload()
    await settle()
    assert.equal(links.length, 3)
    links[2]!.onerror()
    await settle()
    assert.deepEqual(links.slice(3).map(({ href }) => href), ['/assets/world.js', '/assets/engine.js'])
  })
})
