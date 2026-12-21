import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, it } from 'node:test'
import { BRAND_WEB_FILES, findBrandAssets } from '../src/brand.ts'
import { devOnlyGuard, findDevOnly } from '../src/dev-only.ts'
import { nativeFrontendUrl } from '../src/frontend-url.ts'
import { releaseName } from '../src/index.ts'

describe('findBrandAssets', () => {
  let root: string
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'ld-config-vite-'))
    mkdirSync(join(root, 'public'))
  })
  afterEach(() => rmSync(root, { recursive: true, force: true }))

  const add = (...files: string[]) => files.forEach(file => writeFileSync(join(root, 'public', file), ''))
  const f = BRAND_WEB_FILES

  it('lists install icons only when all three are there', () => {
    add(f.icon192, f.icon512)
    assert.equal(findBrandAssets(root).icons, undefined)
    add(f.maskable)
    assert.deepEqual(findBrandAssets(root).icons?.map(icon => [icon.src, icon.purpose]), [
      ['/icon-192.png', 'any'],
      ['/icon-512.png', 'any'],
      ['/icon-maskable-512.png', 'maskable'],
    ])
  })

  it('links the favicons and the Apple icon it finds', () => {
    add(f.favicon, f.favicon32, f.appleTouch)
    const hrefs = findBrandAssets(root).tags('<head></head>').map(tag => tag.attrs?.href)
    assert.deepEqual(hrefs, ['/favicon.svg', '/favicon-32.png', '/apple-touch-icon.png'])
  })

  it('links nothing the app does not have', () => {
    assert.deepEqual(findBrandAssets(root, 'demo.app').tags('<head></head>'), [])
  })

  it('leaves an index.html that links its own icons alone', () => {
    add(f.favicon, f.favicon32, f.appleTouch)
    const html = '<link rel="icon" href="/mine.svg"><link rel="apple-touch-icon" href="/mine.png">'
    assert.deepEqual(findBrandAssets(root).tags(html), [])
  })

  it('adds the link preview image only with a hostname, as a full address', () => {
    add(f.ogImage)
    assert.deepEqual(findBrandAssets(root).tags(''), [])
    const tags = findBrandAssets(root, 'demo.app').tags('')
    const og = tags.find(tag => tag.attrs?.property === 'og:image')
    assert.equal(og?.attrs?.content, 'https://demo.app/og-image.png')
    assert.ok(tags.some(tag => tag.attrs?.name === 'twitter:card'))
  })
})

describe('findDevOnly and devOnlyGuard', () => {
  const files = [{ file: 'a.js', code: 'window.__demoClock=1' }, { file: 'b.js', code: 'clean' }]

  it('finds each marker in each file', () => {
    assert.deepEqual(findDevOnly(files, ['__demoClock', 'Playtest tools']), [{ file: 'a.js', marker: '__demoClock' }])
    assert.deepEqual(findDevOnly(files, []), [])
  })

  function bundle(code: string) {
    return { 'a.js': { type: 'chunk', fileName: 'assets/a.js', code }, 'b.css': { type: 'asset', fileName: 'assets/b.css', source: 'body{}' } }
  }

  function runGuard(markers: string[], mode: string | undefined, code: string) {
    const plugin = devOnlyGuard(markers) as unknown as {
      apply: string
      configResolved: (config: { env: Record<string, string | undefined> }) => void
      generateBundle: (this: { error: (message: string) => never }, options: unknown, bundle: unknown) => void
    }
    assert.equal(plugin.apply, 'build')
    plugin.configResolved({ env: { VITE_DATA_MODE: mode } })
    const context = {
      error: (message: string): never => {
        throw new Error(message)
      },
    }
    plugin.generateBundle.call(context, {}, bundle(code))
  }

  it('fails a live build that still holds playtest code, naming the file', () => {
    assert.throws(() => runGuard(['__demoClock'], 'live', 'x.__demoClock=1'), /"__demoClock" in assets\/a\.js/)
  })

  it('lets a clean live build and any mock build through', () => {
    runGuard(['__demoClock'], 'live', 'clean')
    runGuard(['__demoClock'], 'mock', 'x.__demoClock=1')
    runGuard([], 'live', 'x.__demoClock=1')
  })
})

describe('nativeFrontendUrl', () => {
  it('prefers an explicit address, then the hostname, else nothing', () => {
    assert.equal(nativeFrontendUrl(' https://other.app ', 'demo.app'), 'https://other.app')
    assert.equal(nativeFrontendUrl(undefined, ' demo.app '), 'https://demo.app')
    assert.equal(nativeFrontendUrl('  ', ''), '')
  })
})

describe('releaseName', () => {
  it('names a native release by its build number and a Vercel build by its commit', () => {
    assert.deepEqual(releaseName('1.2.0', { BUILD_NUMBER: '42', VERCEL_GIT_COMMIT_SHA: 'abcdef123' }), { version: '1.2.0', build: '42', release: '1.2.0+42' })
    assert.equal(releaseName('1.2.0', { VERCEL_GIT_COMMIT_SHA: 'abcdef123456' }).release, '1.2.0+abcdef1')
    assert.deepEqual(releaseName(undefined, {}), { version: '0.0.0', build: '', release: '0.0.0' })
  })
})
