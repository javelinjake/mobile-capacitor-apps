import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, it } from 'node:test'
import { BRAND_WEB_FILES, findBrandAssets } from '../../../packages/config-vite/src/brand'
import { WEB_FILES } from './files'

describe('the web files and @ld/config-vite', () => {
  it('agree on the files brand:build puts in public/', () => {
    assert.deepEqual([...Object.values(BRAND_WEB_FILES)].sort(), [...WEB_FILES].sort())
  })

  it('links and lists only the files an app has', () => {
    const root = mkdtempSync(path.join(tmpdir(), 'ld-brand-web-'))
    try {
      mkdirSync(path.join(root, 'public'))
      assert.equal(findBrandAssets(root).icons, undefined)
      assert.deepEqual(findBrandAssets(root).tags('<head></head>'), [])

      for (const file of WEB_FILES)
        writeFileSync(path.join(root, 'public', file), '')
      const withoutHost = findBrandAssets(root)
      assert.deepEqual(withoutHost.icons?.map(icon => icon.purpose), ['any', 'any', 'maskable'])
      const links = withoutHost.tags('<head></head>').map(tag => `${tag.attrs?.rel} ${tag.attrs?.href}`)
      assert.deepEqual(links, ['icon /favicon.svg', 'icon /favicon-32.png', 'apple-touch-icon /apple-touch-icon.png'])

      // A page that links its own favicon keeps it, and the preview image needs the full address.
      const withHost = findBrandAssets(root, 'example.com').tags('<link rel="icon" href="/x.svg">')
      assert.equal(withHost.some(tag => tag.attrs?.rel === 'icon'), false)
      assert.ok(withHost.some(tag => tag.attrs?.property === 'og:image' && tag.attrs.content === 'https://example.com/og-image.png'))
    }
    finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})
