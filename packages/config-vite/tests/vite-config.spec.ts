import type { Plugin, PluginOption, UserConfig } from 'vite'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { afterEach, beforeEach, describe, it } from 'node:test'
import { createViteConfig, withBrandIcons } from '../src/index.ts'
import { pwaOptions } from '../src/pwa.ts'

describe('pwaOptions', () => {
  const base = { name: 'Demo Game', shortName: 'Demo' }

  it('caches the app shell only, never /api', () => {
    const { workbox } = pwaOptions(base)
    const denied = workbox?.navigateFallbackDenylist ?? []
    assert.ok(denied.some(pattern => pattern.test('/api/users/me')))
    assert.ok(!denied.some(pattern => pattern.test('/play')))
    assert.deepEqual(workbox?.runtimeCaching, [])
    assert.ok(workbox?.globIgnores?.includes('**/og-image.png'), 'the link preview image is not precached')
  })

  it('asks before updating and lets the app register the worker itself', () => {
    const options = pwaOptions(base)
    assert.equal(options.registerType, 'prompt')
    assert.equal(options.injectRegister, false)
  })

  it('keeps big lazy chunks out of the first install: 600 KB unless the app needs more', () => {
    assert.equal(pwaOptions(base).workbox?.maximumFileSizeToCacheInBytes, 600 * 1024)
    assert.equal(pwaOptions({ ...base, maxPrecacheKb: 2000 }).workbox?.maximumFileSizeToCacheInBytes, 2000 * 1024)
  })

  it('locks to portrait by default, and follows the device with "any"', () => {
    const manifest = (options: Parameters<typeof pwaOptions>[0]) => pwaOptions(options).manifest || {}
    assert.equal(manifest(base).orientation, 'portrait')
    assert.equal('orientation' in manifest({ ...base, orientation: 'any' }), false)
    assert.equal(manifest(base).background_color, '#ffffff')
    assert.equal(manifest({ ...base, themeColor: '#111111' }).background_color, '#111111', 'background follows the theme colour')
  })

  it('lists and precaches the app\'s own icons, and adds extra shell files', () => {
    const icons = [{ src: '/pixel-192.png', sizes: '192x192', type: 'image/png' }]
    const options = pwaOptions({ ...base, icons, extraGlobPatterns: ['**/*.m4a'] })
    assert.deepEqual(options.manifest && options.manifest.icons, icons)
    assert.deepEqual(options.includeAssets, ['favicon.svg', 'pixel-192.png'])
    assert.ok(options.workbox?.globPatterns?.includes('**/*.m4a'))
  })

  it('makes icons from an SVG only when asked', () => {
    assert.deepEqual(pwaOptions(base).pwaAssets, { disabled: true })
    assert.deepEqual(pwaOptions({ ...base, iconSource: 'logo.svg' }).pwaAssets, { preset: 'minimal-2023', image: 'logo.svg' })
  })
})

function names(plugins: PluginOption[] | undefined): string[] {
  return (plugins ?? []).flat(Infinity as 1).flatMap(plugin => plugin && typeof plugin === 'object' && 'name' in plugin ? [plugin.name] : [])
}

function plugin(config: UserConfig, name: string) {
  const found = (config.plugins ?? []).flat(Infinity as 1).find(item => item && typeof item === 'object' && 'name' in item && item.name === name)
  assert.ok(found, `${name} is in the config`)
  return found as Plugin
}

type Hook = (...args: unknown[]) => unknown
const call = (hook: unknown, ...args: unknown[]) => (hook as Hook)(...args)

describe('createViteConfig', () => {
  let root: string
  const pwa = { name: 'Demo Game', shortName: 'Demo' }
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'ld-config-vite-'))
  })
  afterEach(() => rmSync(root, { recursive: true, force: true }))

  it('gives a web build the service worker, and a native build none', () => {
    assert.ok(names(createViteConfig({ root, pwa }).plugins).includes('vite-plugin-pwa'))
    const native = createViteConfig({ root, pwa, buildTarget: 'native' })
    assert.ok(!names(native.plugins).includes('vite-plugin-pwa'))
    const alias = (native.resolve?.alias ?? {}) as Record<string, string>
    assert.ok(alias['virtual:pwa-register']?.endsWith('register-stub.ts'))
    assert.ok(existsSync(alias['virtual:pwa-register']!), 'the native stub exists where the alias points')
    assert.equal(((createViteConfig({ root }).resolve?.alias ?? {}) as Record<string, string>)['virtual:pwa-register'], undefined)
  })

  it('guards the data mode, except in an app that keeps everything on the device', () => {
    assert.ok(names(createViteConfig({ root }).plugins).includes('ld-data-mode-guard'))
    const offline = names(createViteConfig({ root, offlineOnly: true }).plugins)
    assert.ok(!offline.includes('ld-data-mode-guard') && !offline.includes('ld-dev-only-guard'))
  })

  it('checks an app with no backend for test code in every build but a dev one for a phone', () => {
    const before = process.env.APP_ENV
    const leaks = (buildTarget: 'web' | 'native', appEnv: string) => {
      // 1. Set up: an app with a page only testers should see, built for this
      process.env.APP_ENV = appEnv
      const guard = plugin(createViteConfig({ root, buildTarget, offlineOnly: true, devOnly: ['Playtest'] }), 'ld-dev-only-guard')
      call(guard.configResolved, { env: {} })
      const errors: string[] = []

      // 2. Do one thing: look through what was built
      ;(guard.generateBundle as Hook).call({ error: (message: string) => errors.push(message) }, {}, { a: { type: 'chunk', fileName: 'a.js', code: 'Playtest' } })
      return errors.length
    }

    // 3. Check: only the test build may have it
    try {
      assert.deepEqual([leaks('web', 'dev'), leaks('native', 'prod'), leaks('native', 'staging'), leaks('native', ''), leaks('native', 'dev')], [1, 1, 1, 1, 0])
    }
    finally {
      if (before === undefined)
        delete process.env.APP_ENV
      else
        process.env.APP_ENV = before
    }
  })

  it('refuses a build with no data mode, and lets live or an allowed mock build through', () => {
    const guard = plugin(createViteConfig({ root }), 'ld-data-mode-guard')
    assert.throws(() => call(guard.configResolved, { command: 'build', env: {} }), /VITE_DATA_MODE=live/)
    call(guard.configResolved, { command: 'build', env: { VITE_DATA_MODE: 'live' } })
    call(guard.configResolved, { command: 'build', env: { VITE_DATA_MODE: 'mock', VITE_ALLOW_MOCK_BUILD: '1' } })
    call(guard.configResolved, { command: 'serve', env: {} })
  })

  it('gives a native build its api address, and fails a live one with none', () => {
    const native = (options: Partial<Parameters<typeof createViteConfig>[0]>) =>
      plugin(createViteConfig({ root, buildTarget: 'native', ...options }), 'ld-build-info')
    const result = call(native({ nativeApiUrl: 'https://api.demo.app', meta: { name: 'Demo', description: '', themeColor: '#000', hostname: 'demo.app' } }).config, {}, { mode: 'production', command: 'build' }) as { define: Record<string, string> }
    assert.equal(result.define['import.meta.env.VITE_API_URL'], '"https://api.demo.app"')
    assert.equal(result.define['import.meta.env.VITE_FRONTEND_URL'], '"https://demo.app"')

    writeFileSync(join(root, '.env'), 'VITE_DATA_MODE=live\n')
    assert.throws(() => call(native({}).config, {}, { mode: 'production', command: 'build' }), /needs an api address/)
    call(native({ noApi: true }).config, {}, { mode: 'production', command: 'build' })
  })

  it('writes the page meta, escaped, and a first paint with the app\'s name', () => {
    const meta = { name: 'Tom & "Jerry"', description: '<b>', themeColor: '#123456' }
    const html = plugin(createViteConfig({ root, meta }), 'ld-html-meta')
    const out = call(html.transformIndexHtml, '<div id="root"></div>') as { html: string, tags: Array<{ attrs: Record<string, string> }> }
    assert.ok(out.html.includes('<span>Tom &amp; &quot;Jerry&quot;</span>'))
    assert.ok(out.tags.some(tag => tag.attrs.name === 'description' && tag.attrs.content === '&lt;b>'))
    assert.ok(!out.tags.some(tag => tag.attrs.property === 'og:url'), 'no link preview without a hostname')
  })

  it('uses the brand\'s install icons unless the app lists its own', () => {
    const brand = [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }]
    const own = [{ src: '/pixel.png', sizes: '192x192', type: 'image/png' }]
    assert.deepEqual(withBrandIcons({ ...pwa, iconSource: 'logo.svg' }, { icons: brand }), { ...pwa, icons: brand, iconSource: false })
    assert.deepEqual(withBrandIcons({ ...pwa, icons: own }, { icons: brand }).icons, own)
    assert.deepEqual(withBrandIcons(pwa, {}), pwa)
  })

  it('adds the app link files to web builds only', () => {
    const appLinks = { '.well-known/assetlinks.json': '[]' }
    assert.ok(names(createViteConfig({ root, appLinks }).plugins).includes('ld-emit-files'))
    assert.ok(!names(createViteConfig({ root, appLinks, buildTarget: 'native' }).plugins).includes('ld-emit-files'))
  })

  it('splits framework code from app code', () => {
    const output = createViteConfig({ root }).build?.rollupOptions?.output as { manualChunks: (id: string) => string | undefined }
    assert.equal(output.manualChunks('/repo/node_modules/.pnpm/react-dom@19.0.0/node_modules/react-dom/index.js'), 'react')
    assert.equal(output.manualChunks('/repo/node_modules/react-router/dist/index.js'), 'router')
    assert.equal(output.manualChunks('/repo/node_modules/@tanstack/react-query/build/index.js'), 'query')
    assert.equal(output.manualChunks('/repo/node_modules/.pnpm/phaser@4.3.0/node_modules/phaser/dist/phaser.esm.js'), 'phaser')
    assert.equal(output.manualChunks('/repo/node_modules/zustand/index.js'), undefined)
    assert.equal(output.manualChunks('/repo/src/app/App.tsx'), undefined)
  })

  it('sends /api to the backend in dev and preview when asked', () => {
    const config = createViteConfig({ root, apiProxy: 'http://localhost:3001' })
    assert.deepEqual(config.server?.proxy, { '/api': { target: 'http://localhost:3001', changeOrigin: true } })
    assert.deepEqual(config.preview?.proxy, config.server?.proxy)
    assert.equal(createViteConfig({ root }).preview, undefined)
  })
})
