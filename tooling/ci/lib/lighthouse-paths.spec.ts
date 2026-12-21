import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { lighthousePathsFor } from './lighthouse-paths.mjs'

const apps = [
  { packageName: '@ld/app-notes', web: 'pwa', lighthousePaths: ['/login', '/home?mock-user=ada'] },
  { packageName: '@ld/app-quiz', web: 'pwa' },
  { packageName: '@ld/app-odd', web: 'pwa', lighthousePaths: ['home'] },
]

describe('lighthousePathsFor', () => {
  it('measures the pages the app lists for itself', () => {
    assert.deepEqual(lighthousePathsFor(apps, '@ld/app-notes'), ['/login', '/home?mock-user=ada'])
  })

  it('fails clearly, instead of measuring another app\'s routes, when an app lists none', () => {
    assert.throws(() => lighthousePathsFor(apps, '@ld/app-quiz'), /@ld\/app-quiz has no lighthousePaths in tooling\/apps\/apps\.config\.json/)
    assert.throws(() => lighthousePathsFor(apps, '@ld/app-missing'), /not in tooling\/apps\/apps\.config\.json/)
    assert.throws(() => lighthousePathsFor(apps, undefined), /Pass --app/)
    assert.throws(() => lighthousePathsFor(apps, '@ld/app-odd'), /must each start with "\/": "home"/)
  })
})
