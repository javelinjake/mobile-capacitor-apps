import type { ScaffoldOptions } from './scaffold'
import assert from 'node:assert/strict'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, describe, it } from 'node:test'
import { scaffold, shortName } from './scaffold'

const realRoot = resolve(import.meta.dirname, '../../..')
const roots: string[] = []

/** A throwaway repo with just what the scaffold reads, so tests never touch the real one. */
function fakeRepo() {
  const root = mkdtempSync(join(tmpdir(), 'create-app-'))
  roots.push(root)
  const skip = (source: string) => !/\/(?:node_modules|dist|test-results|\.next|\.data|ios|android)(?:\/|$)/.test(source)
  cpSync(join(realRoot, 'apps/template'), join(root, 'apps/template'), { recursive: true, filter: skip })
  // Its own minimal registry and database list, so the test does not depend on which apps the real repo has today.
  mkdirSync(join(root, 'tooling/apps'), { recursive: true })
  mkdirSync(join(root, 'tooling/cms'), { recursive: true })
  const template = {
    slug: 'template',
    packageName: '@ld/app-template',
    path: 'apps/template/app',
    api: { packageName: '@ld/api-template', path: 'apps/template/api' },
    web: 'pwa',
    lighthousePaths: ['/login', '/home?mock-user=ada'],
    deployable: false,
  }
  writeFileSync(join(root, 'tooling/apps/apps.config.json'), `${JSON.stringify({ apps: [template] }, null, 2)}\n`)
  writeFileSync(join(root, 'tooling/cms/init-databases.sql'), 'CREATE DATABASE template;\nCREATE DATABASE template_test;\n')
  return root
}

afterEach(() => {
  for (const root of roots.splice(0))
    rmSync(root, { recursive: true, force: true })
})

const base: ScaffoldOptions = {
  name: 'Pixel Pitch',
  slug: 'pixel-pitch',
  kind: 'game',
  web: 'playtest',
  appId: 'uk.co.lewisdigital.pixelpitch',
  hostname: 'pixelpitch.app',
  themeColor: '#ffd23f',
  backgroundColor: '#1b1f3b',
  orientation: 'portrait',
  tablet: false,
}

const read = (root: string, path: string) => readFileSync(join(root, path), 'utf8')
const json = (root: string, path: string) => JSON.parse(read(root, path))

describe('scaffold', () => {
  it('writes nothing in a dry run, and reports what it would make', () => {
    const root = fakeRepo()
    const result = scaffold(root, base)
    assert.deepEqual(result.created, ['apps/pixel-pitch/app', 'apps/pixel-pitch/api', 'apps/pixel-pitch/brand', 'apps/pixel-pitch/core', 'apps/pixel-pitch/art'])
    assert.equal(existsSync(join(root, 'apps/pixel-pitch')), false)
    assert.equal(json(root, 'tooling/apps/apps.config.json').apps.length, 1)
  })

  it('names the packages and writes the identity files', () => {
    const root = fakeRepo()
    scaffold(root, base, { dryRun: false })

    assert.equal(json(root, 'apps/pixel-pitch/app/package.json').name, '@ld/app-pixel-pitch')
    assert.equal(json(root, 'apps/pixel-pitch/api/package.json').name, '@ld/api-pixel-pitch')
    const meta = read(root, 'apps/pixel-pitch/app/app.meta.ts')
    assert.match(meta, /name: 'Pixel Pitch'/)
    assert.match(meta, /appId: 'uk\.co\.lewisdigital\.pixelpitch'/)
    assert.match(meta, /orientation: 'portrait'/)
    assert.match(meta, /tablet: false/)
    assert.match(meta, /themeColor: '#ffd23f'/)
    assert.match(read(root, 'apps/pixel-pitch/app/src/config/app.config.ts'), /projectId: 'pixel-pitch'/)
    assert.match(read(root, 'apps/pixel-pitch/app/index.html'), /<title>Pixel Pitch<\/title>/)
    // Its own vibration switch, so two apps on one phone do not share it.
    assert.match(read(root, 'apps/pixel-pitch/app/src/lib/feedback/haptics.ts'), /createHapticsPreference\('pixel-pitch-haptics'\)/)
    // Every native capability starts off; the app turns on what it needs.
    assert.match(meta, /capabilities: \{\n {4}push: false,/)
    assert.match(meta, /appleTeamId: ''/)
  })

  it('gives the api its own database, so apps never share data', () => {
    const root = fakeRepo()
    scaffold(root, base, { dryRun: false })
    assert.match(read(root, 'apps/pixel-pitch/api/payload.config.ts'), /CMS_LOCAL_DATABASE \?\?= 'pixel_pitch'/)
    assert.match(read(root, 'apps/pixel-pitch/api/vitest.integration.config.ts'), /'pixel_pitch_test'/)
    // Written from the registry, so it keeps the template's and adds the new app's.
    const sql = read(root, 'tooling/cms/init-databases.sql')
    assert.deepEqual(sql.split('\n').filter(line => line.startsWith('CREATE')), [
      'CREATE DATABASE template;',
      'CREATE DATABASE template_test;',
      'CREATE DATABASE pixel_pitch;',
      'CREATE DATABASE pixel_pitch_test;',
    ])
    assert.doesNotMatch(read(root, 'apps/pixel-pitch/api/payload.config.ts'), /'template'/)
  })

  it('registers the app with its api, core, web target and bundle budget', () => {
    const root = fakeRepo()
    scaffold(root, base, { dryRun: false })
    const entry = json(root, 'tooling/apps/apps.config.json').apps.find((app: { slug: string }) => app.slug === 'pixel-pitch')
    assert.deepEqual(entry, {
      slug: 'pixel-pitch',
      packageName: '@ld/app-pixel-pitch',
      path: 'apps/pixel-pitch/app',
      api: { packageName: '@ld/api-pixel-pitch', path: 'apps/pixel-pitch/api' },
      core: { packageName: '@ld/pixel-pitch-core', path: 'apps/pixel-pitch/core' },
      web: 'playtest',
      budget: { initialJsKb: 400 },
      deployable: false,
    })
  })

  it('starts every app with the placeholder brand, ready for brand:build', () => {
    const root = fakeRepo()
    scaffold(root, base, { dryRun: false })
    assert.match(read(root, 'apps/pixel-pitch/brand/build.ts'), /buildBrand/)
    assert.match(read(root, 'apps/pixel-pitch/brand/README.md'), /@ld\/app-pixel-pitch brand:build/)
    assert.ok(existsSync(join(root, 'apps/pixel-pitch/app/public/icon-512.png')))
    assert.match(json(root, 'apps/pixel-pitch/app/package.json').scripts['brand:build'], /\.\.\/brand\/build\.ts/)
  })

  it('adds a pure core package and an art folder for a game, and neither for an app', () => {
    const game = fakeRepo()
    scaffold(game, base, { dryRun: false })
    const core = json(game, 'apps/pixel-pitch/core/package.json')
    assert.equal(core.name, '@ld/pixel-pitch-core')
    // Linted from the first commit, like every other workspace, so `pnpm review` covers it.
    assert.equal(core.scripts.lint, 'eslint .')
    assert.equal(core.devDependencies['@ld/config-eslint'], 'workspace:*')
    assert.ok(existsSync(join(game, 'apps/pixel-pitch/core/eslint.config.ts')))
    assert.ok(existsSync(join(game, 'apps/pixel-pitch/core/tests/smoke.spec.ts')))
    assert.ok(existsSync(join(game, 'apps/pixel-pitch/art/README.md')))

    const app = fakeRepo()
    scaffold(app, { ...base, kind: 'app', web: 'pwa', slug: 'notes-app', orientation: 'any', tablet: true }, { dryRun: false })
    assert.equal(existsSync(join(app, 'apps/notes-app/core')), false)
    assert.equal(json(app, 'tooling/apps/apps.config.json').apps.find((entry: { slug: string }) => entry.slug === 'notes-app').budget.initialJsKb, 170)
  })

  it('gives a web app the template\'s Lighthouse pages, since its client starts as the template\'s', () => {
    const root = fakeRepo()
    scaffold(root, { ...base, kind: 'app', web: 'pwa', slug: 'notes-app', orientation: 'any', tablet: true }, { dryRun: false })
    const entry = json(root, 'tooling/apps/apps.config.json').apps.find((app: { slug: string }) => app.slug === 'notes-app')
    assert.deepEqual(entry.lighthousePaths, ['/login', '/home?mock-user=ada'])
  })

  it('refuses a web app, before writing anything, when the template lists no Lighthouse pages', () => {
    const root = fakeRepo()
    const registryPath = join(root, 'tooling/apps/apps.config.json')
    const registry = JSON.parse(readFileSync(registryPath, 'utf8'))
    delete registry.apps[0].lighthousePaths
    writeFileSync(registryPath, JSON.stringify(registry))
    assert.throws(() => scaffold(root, { ...base, web: 'pwa' }, { dryRun: false }), /template has no lighthousePaths/)
    assert.equal(existsSync(join(root, 'apps/pixel-pitch')), false)
  })

  it('leaves out build output, native projects, secrets and the template\'s own database', () => {
    const root = fakeRepo()
    scaffold(root, base, { dryRun: false })
    for (const path of ['node_modules', 'dist', 'ios', 'android', '.env', '.env.local', 'test-results'])
      assert.equal(existsSync(join(root, 'apps/pixel-pitch/app', path)), false, `${path} was copied`)
    assert.equal(existsSync(join(root, 'apps/pixel-pitch/api/next-env.d.ts')), false)
    assert.equal(existsSync(join(root, 'apps/pixel-pitch/api/.next')), false)
  })

  it('refuses a clash, a reserved name, and bad input', () => {
    const root = fakeRepo()
    scaffold(root, base, { dryRun: false })
    assert.throws(() => scaffold(root, base), /already exists/)
    assert.throws(() => scaffold(root, { ...base, slug: 'template' }), /reserved/)
    assert.throws(() => scaffold(root, { ...base, slug: 'Bad Slug' }), /slug/)
    assert.throws(() => scaffold(root, { ...base, appId: 'nodots' }), /bundle id/)
    assert.throws(() => scaffold(root, { ...base, themeColor: 'yellow' }), /colour/)
  })

  it('cuts the short name at 12 characters without leaving a space at the end', () => {
    assert.equal(shortName('Undisclosed Fee'), 'Undisclosed')
    assert.equal(shortName('Pixel Pitch'), 'Pixel Pitch')
    assert.equal(shortName('  Roomsnug  '), 'Roomsnug')
    const root = fakeRepo()
    scaffold(root, { ...base, name: 'Undisclosed Fee' }, { dryRun: false })
    assert.match(read(root, 'apps/pixel-pitch/app/app.meta.ts'), /shortName: 'Undisclosed',/)
  })

  it('escapes quotes in the display name instead of breaking the file', () => {
    const root = fakeRepo()
    scaffold(root, { ...base, name: `Ada's "Club"` }, { dryRun: false })
    assert.match(read(root, 'apps/pixel-pitch/app/app.meta.ts'), /name: 'Ada\\'s "Club"'/)
  })
})
