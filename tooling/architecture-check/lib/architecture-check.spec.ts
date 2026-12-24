import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { after, describe, it } from 'node:test'

const script = resolve(import.meta.dirname, '../architecture-check.sh')
const roots: string[] = []

after(() => {
  for (const root of roots.splice(0))
    rmSync(root, { recursive: true, force: true })
})

/** A throwaway workspace with these files, checked by the real script. Returns its output. */
function check(name: string, files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), 'architecture-check-'))
  roots.push(root)
  const dir = join(root, name)
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true })
    writeFileSync(join(dir, path), text)
  }
  // The shared-package rules also run over the real packages/, so only this workspace's own lines are asserted.
  const result = spawnSync('bash', [script, dir], { encoding: 'utf8' })
  return `${result.stdout}${result.stderr}`
}

const app = (files: Record<string, string>) => check('app', { 'vite.config.ts': 'export default {}\n', ...files })

describe('architecture check: client apps', () => {
  it('fails a relative import that climbs out of one feature into another, and passes one that stays', () => {
    const output = app({
      'src/features/settings/components/Settings.tsx': `import { LINKS } from '../../game/lib/legal-links'\nimport { row } from '../lib/rows'\n`,
      'src/features/game/components/crew/Clash.tsx': `import { crewApi } from '../../api/crew-api'\nimport { cn } from '../../../../lib/cn'\n`,
      'src/features/game/index.ts': `export * from '../shop/catalogue'\n`,
    })
    assert.match(output, /src\/features\/settings\/components\/Settings\.tsx:1 imports features\/game from features\/settings \(\.\.\/\.\.\/game\/lib\/legal-links\)/)
    assert.match(output, /src\/features\/game\/index\.ts:1 imports features\/shop from features\/game/)
    assert.doesNotMatch(output, /Clash\.tsx/)
    assert.doesNotMatch(output, /\.\.\/lib\/rows/)
  })

  it('reads the device clock rule in every screen, including a game\'s own screens and nested components', () => {
    const output = app({
      'src/features/game/GameScreen.tsx': 'export const at = Date.now()\n',
      'src/features/game/league/components/Table.tsx': 'export const at = new Date()\n',
      'src/lib/time.ts': 'export const at = Date.now()\n',
    })
    assert.match(output, /src\/features\/game\/GameScreen\.tsx:1:/)
    assert.match(output, /src\/features\/game\/league\/components\/Table\.tsx:1:/)
    assert.doesNotMatch(output, /src\/lib\/time\.ts/)
  })

  it('fails an allow-list entry whose file no longer breaks its rule, and keeps one that still does', () => {
    const output = app({
      'src/pages/Old.tsx': 'export const at = Date.now()\n',
      'src/pages/Fixed.tsx': 'export const at = 1\n',
      'mobile-ux-allow.txt': '# comment\nclock src/pages/Old.tsx\nclock src/pages/Fixed.tsx\nclock src/pages/Gone.tsx\nhaptic src/pages/Old.tsx\n',
    })
    assert.match(output, /no longer breaks the rule: clock src\/pages\/Fixed\.tsx/)
    assert.match(output, /the file is gone: clock src\/pages\/Gone\.tsx/)
    assert.match(output, /unknown rule: haptic src\/pages\/Old\.tsx/)
    assert.doesNotMatch(output, /src\/pages\/Old\.tsx:1:/)
    assert.doesNotMatch(output, /breaks the rule: clock src\/pages\/Old\.tsx/)
  })

  it('lets only a mock api read navigator.onLine', () => {
    const output = app({
      'src/features/notes/api/notes.mock.ts': 'export const online = navigator.onLine\n',
      'src/features/notes/api/notes.api.ts': 'export const online = navigator.onLine\n',
    })
    assert.match(output, /Raw connectivity check[\s\S]*src\/features\/notes\/api\/notes\.api\.ts:1:/)
    assert.doesNotMatch(output, /notes\.mock\.ts:1:/)
  })

  it('fails Sentry\'s Capacitor SDK in app code', () => {
    const output = app({ 'src/app/sentry.ts': `import * as Sentry from '@sentry/capacitor'\n` })
    assert.match(output, /Sentry's Capacitor SDK imported in app code[\s\S]*src\/app\/sentry\.ts:1:/)
  })
})

describe('architecture check: a shared client package', () => {
  // apps/<slug>/client: the screens every edition's app is built from. No vite.config.ts, and relative imports.
  const client = (files: Record<string, string>) => check('client', files)

  it('holds a package with src/features to the client rules', () => {
    const output = client({
      'src/features/quiz/components/Play.tsx': `import { getApi } from '../../../lib/api/client'\nconst at = Date.now()\n`,
      'src/features/quiz/lib/online.ts': `export const online = () => navigator.onLine\n`,
      'src/lib/share.ts': `import { Share } from '@capacitor/share'\n`,
      'src/features/leagues/lib/rows.ts': `import { x } from '../../quiz/lib/online'\n`,
    })
    assert.match(output, /API or auth client imported inside a component/)
    assert.match(output, /Device clock read in a screen/)
    assert.match(output, /Raw connectivity check in app code/)
    assert.match(output, /Capacitor imported directly in app code/)
    assert.match(output, /imports features\/quiz from features\/leagues/)
  })

  it('leaves a package with no features alone', () => {
    assert.doesNotMatch(client({ 'src/online.ts': `export const online = () => navigator.onLine\n` }), /Raw connectivity check/)
  })
})

describe('architecture check: core packages', () => {
  it('keeps the screen out of the rules: no React and no Phaser', () => {
    // 1. Set up: a rules file that imports both, and one that imports neither
    const drawing = 'import { useState } from \'react\'\nimport { Scene } from \'phaser\'\nexport const rules = [useState, Scene]\n'
    const plain = 'export const rules = []\n'

    // 2. Do one thing: check each
    const caught = check('core', { 'src/rules.ts': drawing })
    const passed = check('core', { 'src/rules.ts': plain })

    // 3. Check: both lines are named, and the plain one is let through
    assert.match(caught, /core packages are pure TypeScript[\s\S]*src\/rules\.ts:1:[\s\S]*src\/rules\.ts:2:/)
    assert.doesNotMatch(passed, /core packages are pure TypeScript/)
  })

  it('fails every source of randomness and the clock, called or passed as a function', () => {
    const output = check('core', {
      'src/rules.ts': [
        'export function roll(random = Math.random) { return random() }',
        'export const started = performance.now()',
        'export const id = crypto.randomUUID()',
        'export const today = new Date()',
        'export const now = Date.now',
        'export const epoch = new Date(0)',
        '// Math.random is never used here',
        'export const myMath = { randomish: 1 }',
        '',
      ].join('\n'),
    })
    for (const line of [1, 2, 3, 4, 5])
      assert.match(output, new RegExp(`src/rules\\.ts:${line}:`), `line ${line}`)
    for (const line of [6, 7, 8])
      assert.doesNotMatch(output, new RegExp(`src/rules\\.ts:${line}:`), `line ${line}`)
  })
})

describe('architecture check: api apps', () => {
  const api = (files: Record<string, string>) => check('api', { 'payload.config.ts': 'export default {}\n', ...files })

  it('fails a bulk update or delete whose result never reaches assertBulk, and passes each way of checking it', () => {
    const output = api({
      'cms/actions/drop.ts': [
        `export async function drop(ctx) {`,
        `  await ctx.payload.delete({`,
        `    collection: 'requests',`,
        `    where: { owner: { equals: 1 } },`,
        `  })`,
        `}`,
      ].join('\n'),
      'cms/actions/checked.ts': [
        `export async function one(ctx) {`,
        `  assertBulk(await ctx.payload.delete({ collection: 'a', where: { id: { in: [1] } } }), 'Dropping a')`,
        `  const moved = await ctx.payload.update({ collection: 'b', where: { owner: { equals: 1 } }, data: {} })`,
        `  assertBulk(moved, 'Moving b')`,
        `  await ctx.payload.update({ collection: 'c', id: 3, data: { done: true } })`,
        `  // architecture: partial-ok (the next run prunes what is left)`,
        `  const pruned = await ctx.payload.delete({ collection: 'd', where: { at: { less_than: 0 } } })`,
        `  return pruned.docs.length`,
        `}`,
      ].join('\n'),
    })
    assert.match(output, /pass its result to assertBulk\ncms\/actions\/drop\.ts:2/)
    assert.doesNotMatch(output, /checked\.ts/)
  })
})

describe('architecture check: CI workflows', () => {
  /** A throwaway repo with its own copy of the script, so the workflows it reads are the ones written here. */
  function checkWorkflow(text: string) {
    const root = mkdtempSync(join(tmpdir(), 'architecture-check-'))
    roots.push(root)
    mkdirSync(join(root, 'tooling/architecture-check'), { recursive: true })
    mkdirSync(join(root, '.github/workflows'), { recursive: true })
    mkdirSync(join(root, 'workspace'))
    const copy = join(root, 'tooling/architecture-check/architecture-check.sh')
    copyFileSync(script, copy)
    writeFileSync(join(root, '.github/workflows/release.yaml'), text)
    return spawnSync('bash', [copy, join(root, 'workspace')], { encoding: 'utf8' })
  }

  it('fails a workflow that runs the full end-to-end suite or Lighthouse', () => {
    for (const step of ['pnpm --filter x test:e2e', 'pnpm turbo run test:e2e', 'pnpm --filter x exec playwright test', 'node tooling/ci/lighthouse.mjs --app x', 'pnpm --filter x test:e2e:smoke && pnpm --filter x test:e2e']) {
      const result = checkWorkflow(`jobs:\n  release:\n    steps:\n      - run: ${step}\n`)
      assert.notEqual(result.status, 0, step)
      assert.match(result.stdout, /Only the smoke test runs in CI[\s\S]*release\.yaml:4:/, step)
    }
  })

  it('passes the smoke test, a Chromium install, and comments', () => {
    const result = checkWorkflow([
      '# The full suite (test:e2e) and Lighthouse are local.',
      'jobs:',
      '  app:',
      '    steps:',
      '      - run: pnpm --filter x exec playwright install --with-deps chromium',
      '      - run: pnpm --filter x test:e2e:smoke',
      '',
    ].join('\n'))
    assert.equal(result.status, 0, result.stdout)
  })
})

describe('architecture check: collections', () => {
  const unmarked = 'export const scores = { slug: \'scores\', fields: [] }\n'
  const marked = `// architecture: public-data\n${unmarked}`

  it('checks an api app\'s collections', () => {
    assert.match(check('api', { 'payload.config.ts': 'export default {}\n', 'cms/collections/scores.ts': unmarked }), /Collection must use ownedCollection[\s\S]*cms\/collections\/scores\.ts/)
    assert.doesNotMatch(check('api', { 'payload.config.ts': 'export default {}\n', 'cms/collections/scores.ts': marked }), /Collection must use/)
  })

  it('checks a shared server package\'s collections, which has no payload.config.ts of its own', () => {
    assert.match(check('server', { 'cms/collections/scores.ts': unmarked }), /Collection must use ownedCollection[\s\S]*cms\/collections\/scores\.ts/)
    assert.doesNotMatch(check('server', { 'cms/collections/scores.ts': marked }), /Collection must use/)
  })
})
