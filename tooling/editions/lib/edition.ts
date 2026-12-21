import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { apiDatabases, REGISTRY_PATH } from '../../apps/lib/registry'
import { INIT_DATABASES_PATH, initDatabasesSql } from '../../cms/lib/databases'
import { contentFiles, contrast, editionSource, patchAppMeta, patchE2e, patchReadme, patchTheme } from './edition-files'

// A new Undisclosed Fee sport, made from the rugby edition. Every file rugby shares with the other editions is
// rugby's with the sport's names swapped in (`render`); the few that are the sport's own (identity, colour, questions,
// its smoke test) are written from the options; and the sport is registered where the game, the client and the
// tooling look for it. `drift.spec.ts` renders rugby as motorsport and checks the result is motorsport, so the
// editions cannot drift apart and a new one always starts from what they share.

/** The edition every new sport is made from: its questions are a hand-written seed, the simplest plug-in. */
export const SOURCE = { sport: 'rugby', label: 'Rugby' }

export interface GlyphPart {
  d: string
  solid?: boolean
}

export interface EditionOptions {
  /** Lower case, no spaces: `cricket`. It names the folder, the packages, the databases and the code. */
  sport: string
  /** The app's name: `Undisclosed Fee: Cricket`. */
  name: string
  /** The sport's name in a sentence's first word: `Cricket`. */
  label: string
  /** The logo bar and the app's one highlight colour. */
  accent: string
  /** The ball, on a 100 x 100 grid. */
  glyph: { rotate?: number, parts: GlyphPart[] }
}

/** The logo's ink: text on the accent is this colour, so the accent must be light enough to read it on. */
export const INK = '#0E0E0E'

/** A plain round ball, until the sport draws its own. */
export const DEFAULT_GLYPH: EditionOptions['glyph'] = { parts: [{ d: 'M10 50A40 40 0 1 0 90 50A40 40 0 1 0 10 50Z' }, { d: 'M50 10V90M10 50H90' }] }

export const SPORT_CONFIG = 'apps/undisclosed-fee/client/src/config/sport.ts'

export const folderOf = (sport: string) => `apps/undisclosed-fee-${sport}`

/** The accents the client already gives a sport (`config/sport.ts`), upper case. */
export function usedAccents(root: string): string[] {
  const source = readFileSync(join(root, SPORT_CONFIG), 'utf8')
  return [...source.matchAll(/accent: '(#[0-9A-F]{6})'/gi)].map(m => m[1]!.toUpperCase())
}

export function validateEdition(root: string, options: EditionOptions) {
  const { sport, accent } = options
  if (!/^[a-z][a-z0-9]{2,20}$/.test(sport))
    throw new Error(`--sport "${sport}" must be 3 to 21 lower case letters or digits, starting with a letter.`)
  if (sport === 'football' || existsSync(join(root, folderOf(sport))))
    throw new Error(`${sport} already has an edition.`)
  if (new RegExp(`^\\s+${sport}: \\{`, 'm').test(readFileSync(join(root, SPORT_CONFIG), 'utf8')))
    throw new Error(`The client already has a ${sport} theme in ${SPORT_CONFIG}.`)
  if (!/^#[0-9A-F]{6}$/i.test(accent))
    throw new Error(`--accent "${accent}" must look like #3DDC84.`)
  if (usedAccents(root).includes(accent.toUpperCase()))
    throw new Error(`${accent} is another sport's accent. Each sport needs its own.`)
  if (contrast(accent, INK) < 4.5)
    throw new Error(`${accent} is too dark: the logo's ink on it is ${contrast(accent, INK).toFixed(1)}:1, and it needs 4.5:1.`)
  if (!options.name.trim() || !options.label.trim())
    throw new Error('The edition needs a name.')
  if (options.glyph.parts.length === 0 || options.glyph.parts.some(p => !/^[MLHVCSQTAZ0-9.,\s-]+$/i.test(p.d)))
    throw new Error('The glyph must be SVG path data (M, L, A ... commands on a 100 x 100 grid).')
}

/** `--glyph`: path data, or an .svg file whose paths are the ball (a path with a fill is solid). */
export function readGlyph(value: string | undefined, rotate?: number): EditionOptions['glyph'] {
  if (!value)
    return rotate === undefined ? DEFAULT_GLYPH : { rotate, parts: DEFAULT_GLYPH.parts }
  const parts = value.trim().endsWith('.svg')
    ? [...readFileSync(value, 'utf8').matchAll(/<path\b[^>]*>/g)].map(([tag]) => ({
        d: tag.match(/\bd="([^"]+)"/)?.[1] ?? '',
        ...(/\bfill="(?!none)[^"]+"/.test(tag) ? { solid: true } : {}),
      }))
    : [{ d: value.trim() }]
  return rotate === undefined ? { parts } : { rotate, parts }
}

// The names of a sport in rugby's files, longest first so one swap never sees another's result.
function names(sport: string, label: string): Array<[string, string]> {
  return [[`undisclosed-fee-${sport}`, 'slug'], [`undisclosed_fee_${sport}`, 'database'], [`${sport}Pack`, 'pack'], [label, 'label'], [sport, 'sport']]
}

/** Rugby's text with another sport's names, in one pass. */
export function render(text: string, to: { sport: string, label: string }, from = SOURCE): string {
  const target = Object.fromEntries(names(to.sport, to.label).map(([value, key]) => [key, value]))
  const source = names(from.sport, from.label)
  const keyOf = new Map(source)
  const pattern = new RegExp(source.map(([value]) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g')
  return text.replace(pattern, found => target[keyOf.get(found)!]!)
}

/**
 * Rugby's files that are the sport's own, relative to the edition folder. The rest are every edition's, rendered.
 * Brand art and the api's migrations and types are made by commands once the files exist.
 */
export function isOwn(path: string, sport = SOURCE.sport): boolean {
  return [
    /^app\/(app\.meta\.ts|README\.md|src\/assets\/theme\.css|public\/favicon\.svg)$/,
    new RegExp(`^app/tests/e2e/(helpers|${sport})\\.(spec\\.)?ts$`),
    /^content\/(?!pipeline\/(cli|studio)\.ts$|vitest\.config\.ts$)/,
    /^api\/(cms\/migrations\/|payload-types\.ts$)/,
    /^brand\/(?!build\.ts$|README\.md$)/,
    /\.png$/,
    /^(app\/)?(android|ios)\//,
  ].some(rule => rule.test(path))
}

/** The committed files of an edition folder, relative to it. */
export function editionFiles(root: string, sport: string): string[] {
  const folder = folderOf(sport)
  return execFileSync('git', ['ls-files', '-z', '--', folder], { cwd: root, encoding: 'utf8' })
    .split('\0')
    .filter(Boolean)
    .map(path => path.slice(folder.length + 1))
}

/** Every edition's files, rugby's rendered for this sport: path (from the repo root) to contents. */
export function sharedFiles(root: string, to: { sport: string, label: string }): Map<string, string> {
  const files = new Map<string, string>()
  for (const path of editionFiles(root, SOURCE.sport).filter(p => !isOwn(p))) {
    const text = readFileSync(join(root, folderOf(SOURCE.sport), path), 'utf8')
    files.set(`${folderOf(to.sport)}/${path}`, render(text, to))
  }
  return files
}

/** The sport's own files: its identity, colour, edition words, placeholder questions and smoke test. */
export function ownFiles(root: string, options: EditionOptions): Map<string, string> {
  const rugby = (path: string) => render(readFileSync(join(root, folderOf(SOURCE.sport), path), 'utf8'), options)
  const folder = folderOf(options.sport)
  const files = new Map<string, string>([
    [`${folder}/app/app.meta.ts`, patchAppMeta(rugby('app/app.meta.ts'), options)],
    [`${folder}/app/README.md`, patchReadme(rugby('app/README.md'), options)],
    [`${folder}/app/src/assets/theme.css`, patchTheme(rugby('app/src/assets/theme.css'), options)],
    [`${folder}/app/tests/e2e/helpers.ts`, patchE2e(rugby('app/tests/e2e/helpers.ts'))],
    [`${folder}/app/tests/e2e/${options.sport}.spec.ts`, patchE2e(rugby(`app/tests/e2e/${SOURCE.sport}.spec.ts`))],
    [`apps/undisclosed-fee/core/src/editions/${options.sport}.ts`, editionSource(rugby(`../undisclosed-fee/core/src/editions/${SOURCE.sport}.ts`), options)],
  ])
  for (const [path, text] of contentFiles(rugby, options))
    files.set(`${folder}/content/${path}`, text)
  return files
}

const CORE_PACKAGE = 'apps/undisclosed-fee/core/package.json'
const ALL_EDITIONS = 'apps/undisclosed-fee/core/tests/all-editions.ts'

function sportEntry({ sport, label, accent, glyph }: EditionOptions) {
  const parts = glyph.parts.map(p => `        { d: '${p.d}'${p.solid ? ', solid: true' : ''} },`).join('\n')
  return `  ${sport}: {\n    label: '${label.replace(/'/g, '\\\'')}',\n    accent: '${accent.toUpperCase()}',\n    glyph: {\n${glyph.rotate === undefined ? '' : `      rotate: ${glyph.rotate},\n`}      parts: [\n${parts}\n      ],\n    },\n  },\n`
}

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`

/** The files that list the sports, each with this one added: path to new contents. */
export function registrations(root: string, options: EditionOptions): Map<string, string> {
  const read = (path: string) => readFileSync(join(root, path), 'utf8')
  const { sport } = options
  const files = new Map<string, string>()

  // The client: the sport's ball and accent, for the logo, the icons and the theme test.
  const config = read(SPORT_CONFIG)
    .replace(/^export type Sport = (.+)$/m, `export type Sport = $1 | '${sport}'`)
    .replace(/\n\}\n\n\/\*\* The logo's fixed colours/, `\n${sportEntry(options)}}\n\n/** The logo's fixed colours`)
  if (!config.includes(`| '${sport}'`) || !config.includes(`  ${sport}: {`))
    throw new Error(`${SPORT_CONFIG} has changed shape: add the sport to it by hand.`)
  files.set(SPORT_CONFIG, config)

  // The edition is imported by its own path.
  const core = JSON.parse(read(CORE_PACKAGE))
  core.exports = Object.fromEntries(Object.entries({ ...core.exports, [`./editions/${sport}`]: `./src/editions/${sport}.ts` })
    .sort(([a], [b]) => (a === '.' ? -1 : b === '.' ? 1 : a.localeCompare(b))))
  files.set(CORE_PACKAGE, json(core))

  // Rules checked for every edition cover it.
  const all = read(ALL_EDITIONS)
  const imports = [...all.matchAll(/^import \{ \w+ \} from '\.\.\/src\/editions\/\w+'\n/gm)].map(m => m[0])
  const sorted = [...imports, `import { ${sport} } from '../src/editions/${sport}'\n`].sort()
  const editions = all.replace(imports.join(''), sorted.join('')).replace(/EDITIONS: Edition\[\] = \[(.+)\]/, `EDITIONS: Edition[] = [$1, ${sport}]`)
  if (!editions.includes(`, ${sport}]`) || imports.length === 0)
    throw new Error(`${ALL_EDITIONS} has changed shape: add the sport to it by hand.`)
  files.set(ALL_EDITIONS, editions)

  // The app, its api and its databases: rugby's entry, renamed.
  const registry = JSON.parse(read(REGISTRY_PATH))
  const source = registry.apps.find((app: { slug: string }) => app.slug === `undisclosed-fee-${SOURCE.sport}`)
  registry.apps.push(JSON.parse(render(JSON.stringify(source), options)))
  files.set(REGISTRY_PATH, json(registry))
  files.set(INIT_DATABASES_PATH, initDatabasesSql(apiDatabases(registry.apps)))
  return files
}

export interface EditionPlan {
  /** Path from the repo root to contents. */
  files: Map<string, string>
  created: string[]
  edited: string[]
}

export function planEdition(root: string, options: EditionOptions): EditionPlan {
  validateEdition(root, options)
  const made = new Map([...sharedFiles(root, options), ...ownFiles(root, options)])
  const edited = registrations(root, options)
  return { files: new Map([...made, ...edited]), created: [...made.keys()].sort(), edited: [...edited.keys()].sort() }
}

export function writeEdition(root: string, plan: EditionPlan, sport: string) {
  // Payload writes the first migration here, and makes only the last folder.
  mkdirSync(join(root, folderOf(sport), 'api/cms/migrations'), { recursive: true })
  for (const [path, text] of plan.files) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
}
