import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { editionFiles, folderOf, isOwn, render, sharedFiles, SOURCE } from './edition'

// The editions must not drift apart: every file they share is rugby's with the sport's names, which is also what
// `pnpm create:edition` writes for a new sport. A fix made to one edition's shared file has to go to all of them.

const root = fileURLToPath(new URL('../../../', import.meta.url))
const read = (path: string) => readFileSync(join(root, path), 'utf8')

test('motorsport\'s shared files are rugby\'s, renamed', () => {
  const expected = sharedFiles(root, { sport: 'motorsport', label: 'Motorsport' })
  const drifted = [...expected].filter(([path, text]) => !existsSync(join(root, path)) || read(path) !== text).map(([path]) => path)
  assert.deepEqual(drifted, [], `These differ from rugby's (renamed). Make the same change in every edition:\n${drifted.join('\n')}`)
})

test('motorsport has no shared file that rugby lacks', () => {
  const rugby = new Set(editionFiles(root, SOURCE.sport).map(path => render(path, { sport: 'motorsport', label: 'Motorsport' })))
  const extra = editionFiles(root, 'motorsport').filter(path => !isOwn(path, 'motorsport') && !rugby.has(path))
  // Motorsport makes its questions with a generator; that is its own.
  assert.deepEqual(extra.filter(path => !path.startsWith('content/')), [])
})

test('football\'s copies of the sport-neutral files are the same, but for where the shared packages are', () => {
  const neutral = editionFiles(root, SOURCE.sport).filter(path => !isOwn(path) && !/rugby/i.test(read(`${folderOf(SOURCE.sport)}/${path}`)))
  assert.ok(neutral.length > 20)
  // Football sits beside the shared packages; another edition reaches them through apps/undisclosed-fee.
  const drifted = neutral.filter(path => existsSync(join(root, 'apps/undisclosed-fee', path))
    && read(`apps/undisclosed-fee/${path}`) !== read(`${folderOf(SOURCE.sport)}/${path}`).replaceAll('../undisclosed-fee/', ''))
  assert.deepEqual(drifted, [])
})
