import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { findDevOnly } from '../../../packages/config-vite/src/dev-only.ts'

// The release-build guard in @ld/config-vite: development and playtest code found by its markers.
describe('findDevOnly', () => {
  const markers = ['__pixelPitchClock', 'Up five leagues']

  it('names each file and marker found', () => {
    const files = [
      { file: 'assets/index.js', code: 'window.__pixelPitchClock={advance:e=>e}' },
      { file: 'assets/screens.js', code: 'label:"Up five leagues",x:"__pixelPitchClock"' },
      { file: 'sw.js', code: 'self.addEventListener("fetch",()=>{})' },
    ]
    assert.deepEqual(findDevOnly(files, markers), [
      { file: 'assets/index.js', marker: '__pixelPitchClock' },
      { file: 'assets/screens.js', marker: '__pixelPitchClock' },
      { file: 'assets/screens.js', marker: 'Up five leagues' },
    ])
  })

  it('finds nothing in a clean build, or with no markers', () => {
    assert.deepEqual(findDevOnly([{ file: 'a.js', code: 'const mode="live"' }], markers), [])
    assert.deepEqual(findDevOnly([{ file: 'a.js', code: 'window.__pixelPitchClock' }], []), [])
  })
})
