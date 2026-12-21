import type { EditionOptions } from './edition'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { DEFAULT_GLYPH, planEdition, readGlyph, render, usedAccents, validateEdition } from './edition'
import { contrast, placeholderSeed } from './edition-files'

const root = fileURLToPath(new URL('../../../', import.meta.url))
// Whatever sports the repo has by now, the test sport takes a light accent none of them uses.
const ACCENT = ['#7FDBFF', '#E7F59A', '#FFB3C7', '#9AF5E1'].find(colour => !usedAccents(root).includes(colour))!
const SPORT: EditionOptions = { sport: 'notasport', name: 'Undisclosed Fee: Notasport', label: 'Notasport', accent: ACCENT, glyph: DEFAULT_GLYPH }

test('renames in one pass, so a name that contains another is not renamed twice', () => {
  const to = { sport: 'rugbyleague', label: 'Rugby league' }
  assert.equal(render('@ld/app-undisclosed-fee-rugby rugbyPack Rugby rugby undisclosed_fee_rugby', to), '@ld/app-undisclosed-fee-rugbyleague rugbyleaguePack Rugby league rugbyleague undisclosed_fee_rugbyleague')
})

test('turns down a sport that exists, a bad id, and an accent that is taken or too dark', () => {
  assert.throws(() => validateEdition(root, { ...SPORT, sport: 'motorsport' }), /already has an edition/)
  assert.throws(() => validateEdition(root, { ...SPORT, sport: 'Ice Hockey' }), /lower case/)
  assert.throws(() => validateEdition(root, { ...SPORT, accent: '#3ddc84' }), /another sport's accent/)
  assert.throws(() => validateEdition(root, { ...SPORT, accent: '#203040' }), /too dark/)
  assert.throws(() => validateEdition(root, { ...SPORT, glyph: { parts: [{ d: '<script>' }] } }), /path data/)
  validateEdition(root, SPORT)
})

test('measures contrast as WCAG does', () => {
  assert.equal(Math.round(contrast('#FFFFFF', '#000000')), 21)
  assert.ok(contrast('#3DDC84', '#0E0E0E') > 10)
})

test('reads a glyph as path data, and turns it', () => {
  assert.deepEqual(readGlyph('M0 0L10 10', -30), { rotate: -30, parts: [{ d: 'M0 0L10 10' }] })
  assert.equal(readGlyph(undefined), DEFAULT_GLYPH)
})

const plan = planEdition(root, SPORT)
function file(path: string) {
  const text = plan.files.get(path)
  assert.ok(text !== undefined, `${path} is not in the plan`)
  return text
}

test('makes the app, api, brand and content folders, and the edition', () => {
  for (const area of ['app', 'api', 'brand', 'content'])
    assert.ok(plan.created.some(path => path.startsWith(`apps/undisclosed-fee-notasport/${area}/`)), area)
  assert.ok(plan.created.includes('apps/undisclosed-fee/core/src/editions/notasport.ts'))
  assert.ok(plan.created.includes('apps/undisclosed-fee-notasport/app/tests/e2e/notasport.spec.ts'))
  // Made by commands once the files exist, for this sport's roles.
  assert.ok(!plan.created.some(path => /cms\/migrations|payload-types|\.png$|\/(?:android|ios)\//.test(path)))
})

test('leaves nothing of rugby\'s in what it writes', () => {
  const left = plan.created.filter(path => /rugby/i.test(file(path)))
  // The edition says which words it started from; the e2e checks no other sport's word shows.
  assert.deepEqual(left, ['apps/undisclosed-fee/core/src/editions/notasport.ts'])
  assert.ok(!/rugby/i.test(file('apps/undisclosed-fee/core/src/editions/notasport.ts').replace('from rugby\'s words', '')))
})

test('gives the app its identity and colour', () => {
  const meta = file('apps/undisclosed-fee-notasport/app/app.meta.ts')
  assert.match(meta, /name: 'Undisclosed Fee: Notasport',/)
  assert.match(meta, /shortName: 'UF Notasport',/)
  assert.match(meta, /appId: 'uk\.co\.lewisdigital\.undisclosedfeenotasport',/)
  assert.match(meta, /hostname: 'notasport\.undisclosedfee\.app',/)
  assert.ok(meta.includes(`themeColor: '${ACCENT}',`))
  const theme = file('apps/undisclosed-fee-notasport/app/src/assets/theme.css')
  assert.ok(theme.includes(`--color-primary: ${ACCENT};`))
  assert.ok(!/green/.test(theme))
  assert.match(file('apps/undisclosed-fee-notasport/app/README.md'), /^Undisclosed Fee: Notasport\. The notasport edition/)
})

test('registers the sport where the game, the client and the tooling look', () => {
  assert.deepEqual(plan.edited, [
    'apps/undisclosed-fee/client/src/config/sport.ts',
    'apps/undisclosed-fee/core/package.json',
    'apps/undisclosed-fee/core/tests/all-editions.ts',
    'tooling/apps/apps.config.json',
    'tooling/cms/init-databases.sql',
  ])
  assert.match(file('apps/undisclosed-fee/client/src/config/sport.ts'), /export type Sport = .* \| 'notasport'\n/)
  assert.match(file('apps/undisclosed-fee/client/src/config/sport.ts'), /\n {2}notasport: \{\n {4}label: 'Notasport',\n {4}accent: '#[0-9A-F]{6}',/)
  assert.equal(JSON.parse(file('apps/undisclosed-fee/core/package.json')).exports['./editions/notasport'], './src/editions/notasport.ts')
  const all = file('apps/undisclosed-fee/core/tests/all-editions.ts')
  const imports = all.split('\n').filter(line => line.startsWith('import { '))
  assert.ok(imports.includes('import { notasport } from \'../src/editions/notasport\''))
  assert.deepEqual(imports, [...imports].sort())
  assert.match(all, /EDITIONS: Edition\[\] = \[football, .*, notasport\]/)
  const app = JSON.parse(file('tooling/apps/apps.config.json')).apps.at(-1)
  assert.equal(app.slug, 'undisclosed-fee-notasport')
  assert.equal(app.api.packageName, '@ld/api-undisclosed-fee-notasport')
  assert.match(file('tooling/cms/init-databases.sql'), /CREATE DATABASE undisclosed_fee_notasport;\nCREATE DATABASE undisclosed_fee_notasport_test;/)
})

test('starts the sport on placeholder questions the game accepts', () => {
  const seed = placeholderSeed()
  const ids = new Set(seed.people.people.map(p => p.id))
  assert.equal(seed.matchdays.matchdays.length, 5)
  assert.ok(seed.matchdays.matchdays.every(day => day.questions.length === 5))
  for (const question of seed.questions.questions) {
    assert.ok(question.answers.every(a => ids.has(a.person)))
    assert.ok(question.answers.reduce((sum, a) => sum + a.share, 0) <= 1)
  }
  assert.match(file('apps/undisclosed-fee-notasport/content/pipeline/pack.ts'), /export const notasportPack = bundlePack\(\{\n {2}edition: notasport,/)
  assert.match(file('apps/undisclosed-fee-notasport/app/tests/e2e/helpers.ts'), /box\.fill\('Exa'\)/)
  assert.ok(!('build:seed' in JSON.parse(file('apps/undisclosed-fee-notasport/content/package.json')).scripts))
})
