import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { nativeFrontendUrl } from '../../../packages/config-vite/src/frontend-url'

describe('the web address a native build uses', () => {
  it('comes from the hostname, so a shared link opens for someone else', () => {
    assert.equal(nativeFrontendUrl(undefined, 'acme.app'), 'https://acme.app')
    assert.equal(nativeFrontendUrl('  ', 'acme.app'), 'https://acme.app')
  })

  it('is VITE_FRONTEND_URL when that is set', () => {
    assert.equal(nativeFrontendUrl('https://staging.acme.app', 'acme.app'), 'https://staging.acme.app')
  })

  it('is empty for an app with no domain yet', () => {
    assert.equal(nativeFrontendUrl(undefined, ''), '')
    assert.equal(nativeFrontendUrl(undefined, undefined), '')
  })
})
