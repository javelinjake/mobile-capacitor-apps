import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { command, packageFor, sports } from './sports'

const root = fileURLToPath(new URL('../../../', import.meta.url))

test('every edition folder is a sport, football first', () => {
  const found = sports(root)
  assert.equal(found[0], 'football')
  assert.ok(found.includes('rugby'))
  assert.ok(found.includes('motorsport'))
})

test('football runs from the pipeline and Studio packages, every other sport from its content package', () => {
  assert.equal(packageFor('football', 'pipeline'), '@ld/undisclosed-fee-pipeline')
  assert.equal(packageFor('football', 'studio'), '@ld/undisclosed-fee-studio')
  assert.equal(packageFor('rugby', 'pipeline'), '@ld/undisclosed-fee-rugby-content')
})

test('passes the rest on, and refuses a sport it does not know', () => {
  assert.deepEqual(command(root, 'pipeline', ['rugby', 'export', '--out', 'x']), { args: ['--filter', '@ld/undisclosed-fee-rugby-content', 'pipeline', 'export', '--out', 'x'] })
  assert.match((command(root, 'studio', ['notasport']) as { error: string }).error, /Say which sport/)
})
