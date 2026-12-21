import type { EditionOptions } from './edition'

// The files that are a sport's own, written from its options. Most start as rugby's (rendered with the sport's names)
// and change only what is rugby's: a test fails if rugby's file changes shape so that a change no longer applies.

const quote = (value: string) => `'${value.replace(/\\/g, '\\\\').replace(/'/g, '\\\'')}'`

function replace(text: string, pattern: RegExp, by: string, what: string) {
  if (!pattern.test(text))
    throw new Error(`Rugby's ${what} has changed shape: update tooling/editions/lib/edition-files.ts.`)
  return text.replace(pattern, by)
}

export function patchAppMeta(text: string, { sport, name, label, accent }: EditionOptions) {
  let meta = text
  const set = (key: string, value: string) => {
    meta = replace(meta, new RegExp(`^(  ${key}: )'[^'\\n]*',$`, 'm'), `$1${quote(value)},`, `app.meta.ts ${key}`)
  }
  set('name', name)
  set('shortName', `UF ${label}`)
  set('description', `The daily ${label.toLowerCase()} quiz where the rarer answer is the bargain.`)
  set('appId', `uk.co.lewisdigital.undisclosedfee${sport}`)
  set('hostname', `${sport}.undisclosedfee.app`)
  set('themeColor', accent.toUpperCase())
  return meta
}

export function patchReadme(text: string, { name, label }: EditionOptions) {
  const intro = `${name}. The ${label.toLowerCase()} edition of Undisclosed Fee: the same daily quiz, with ${label.toLowerCase()}'s\nquestions, words and colour.`
  return replace(text, /^[^\n]+\n[^\n]+\n(?=\n)/, `${intro}\n`, 'README.md intro')
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

/** WCAG contrast of two #rrggbb colours, 1 to 21. */
export function contrast(a: string, b: string) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light! + 0.05) / (dark! + 0.05)
}

export function patchTheme(text: string, { sport, accent }: EditionOptions) {
  let theme = replace(text, /--color-primary: #[0-9A-F]{6};/i, `--color-primary: ${accent.toUpperCase()};`, 'theme.css primary')
  theme = replace(theme, /(#0E0E0E on the\n \* )green passes \(about \d+:1\)/, `$1accent passes (about ${Math.round(contrast(accent, '#0E0E0E'))}:1)`, 'theme.css contrast note')
  theme = replace(theme, new RegExp(`${sport}'s green`), `${sport}'s accent`, 'theme.css colour name')
  return replace(theme, /one green for/, 'one accent for', 'theme.css colour use')
}

/** The placeholder people are "Example Player A" and so on: three letters find them all. */
export function patchE2e(text: string) {
  return text
    .replace(/box\.fill\('Jon'\)/, 'box.fill(\'Exa\')')
    .replace(/box\.fill\('Jonny Wilk'\)/, 'box.fill(\'Example Pl\')')
    .replace(/name: \/Jonny Wilkinson\//, 'name: /Example Player A/')
}

const TOPICS = [
  ['legends', 'Legends'],
  ['cup-finals', 'Cup finals'],
  ['national-team', 'National team'],
  ['coaches', 'Coaches'],
  ['cult-heroes', 'Cult heroes'],
] as const

/** Rugby's edition with the sport's names, neutral topics, and a note to rewrite every word. */
export function editionSource(text: string, { sport, label }: EditionOptions) {
  const header = `// The ${label.toLowerCase()} edition. The game and its numbers are football's (\`base.ts\`); only the words here are
// ${label.toLowerCase()}'s, and all of them are in this file. Import it by its own path
// (\`@ld/undisclosed-fee-core/editions/${sport}\`), never through the package's index.
//
// Made by \`pnpm create:edition\` from rugby's words. Before launch, rewrite every word for ${label.toLowerCase()}: the
// band names, story lines, jokes, topics, who can be an answer (roles) and the copy. The placeholder questions in
// apps/undisclosed-fee-${sport}/content/data use these topics and roles, so change them together.

`
  const topics = `topics: [\n${TOPICS.map(([id, name]) => `    { id: '${id}', label: '${name}' },`).join('\n')}\n  ],`
  const body = replace(text, /^(?:\/\/[^\n]*\n)+\n/m, header, `edition comment`)
  return replace(body, /topics: \[\n[\s\S]*?\n {2}\],/, topics, 'edition topics')
}

const LETTERS = 'ABCDEFGHIJKL'

/**
 * Made-up people and five matchdays, so the app, its api and the pipeline run before the real questions exist. Five,
 * as football and rugby have: a day missed can be played late only once its questions are not today's again.
 */
export const PLACEHOLDER_DAYS = 5

export function placeholderSeed() {
  const players = [...LETTERS].map((letter, i) => ({ id: `example-player-${letter.toLowerCase()}`, name: `Example Player ${letter}`, aliases: [], kind: 'player', fame: 95 - i * 5 }))
  const coaches = [...'ABC'].map((letter, i) => ({ id: `example-coach-${letter.toLowerCase()}`, name: `Example Coach ${letter}`, aliases: [], kind: 'coach', fame: 80 - i * 10 }))
  // One obvious answer, a middle, and a last answer cheap enough to be a steal: every band a day can show.
  const shares = (ids: string[]) => ids.map((person, i) => ({ person, share: i === 0 ? 0.3 : i === ids.length - 1 ? 0.005 : 0.04 }))
  const question = (day: number, n: number, answerType: string, ask: string, ids: string[]) => ({
    id: `placeholder-${day}-${n}`,
    prompt: `Placeholder ${day}.${n}: ${ask}`,
    topic: TOPICS[(day + n) % TOPICS.length]![0],
    answerType,
    difficulty: n % 2 === 1 ? 'easy' : 'medium',
    answers: shares(ids),
    sources: [],
  })
  const playerIds = players.map(p => p.id)
  const days = Array.from({ length: PLACEHOLDER_DAYS }, (_, i) => i + 1).map(day => [
    // The first question leaves players out, so a later answer can be a right name for the wrong question.
    question(day, 1, 'player', 'name a player from the first six', playerIds.slice(0, 6)),
    question(day, 2, 'player', 'name a player from the last six', playerIds.slice(6)),
    question(day, 3, 'player', 'name a player', playerIds),
    question(day, 4, 'coach', 'name a coach', coaches.map(c => c.id)),
    question(day, 5, 'any', 'name anyone', [...playerIds.slice(0, 4), ...coaches.map(c => c.id)]),
  ])
  const questions = days.flat()
  return {
    people: { note: 'Placeholder people: replace them with the sport\'s.', people: [...players, ...coaches] },
    questions: { questions },
    matchdays: { matchdays: days.map((day, i) => ({ slot: i + 1, questions: day.map(q => q.id) })) },
  }
}

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`

/** The content package: placeholder questions, the plug-in and its checks. Paths are relative to `content/`. */
export function contentFiles(rugby: (path: string) => string, { sport, label }: EditionOptions): Map<string, string> {
  const pkg = JSON.parse(rugby('content/package.json'))
  delete pkg.scripts['build:seed']
  const seed = placeholderSeed()
  const pack = replace(rugby('content/pipeline/pack.ts'), /words: \{[^\n]*\},/, `words: { examplePrompt: 'Name a player who won a cup final', fans: 'UK ${label.toLowerCase()} fans' },`, 'pack.ts words')
  return new Map([
    ['package.json', json(pkg)],
    ['.gitignore', rugby('content/.gitignore')],
    ['tsconfig.json', rugby('content/tsconfig.json')],
    ['eslint.config.ts', 'import { createEslintConfig } from \'@ld/config-eslint\'\n\nexport default createEslintConfig(import.meta.dirname)\n'],
    ['pipeline/pack.ts', pack],
    ['data/people.json', json(seed.people)],
    ['data/questions.json', json(seed.questions)],
    ['data/matchdays.json', json(seed.matchdays)],
    ['src/index.ts', `import type { ContentBundle } from '@ld/undisclosed-fee-core'
import matchdays from '../data/matchdays.json' with { type: 'json' }
import people from '../data/people.json' with { type: 'json' }
import questions from '../data/questions.json' with { type: 'json' }

/**
 * The ${label.toLowerCase()} seed content. The ${sport} api's seed script imports it into the database and the ${sport} app's mock
 * and offline playtest build play from it. It holds every answer, so the live app must never import it.
 *
 * PLACEHOLDER: five matchdays of made-up people, so everything runs from the first day. Replace data/*.json with the
 * sport's people and questions (by hand, or with a generator like motorsport's \`generator/\`), then load and check
 * them with \`pnpm pipeline ${sport} run\` and \`pnpm studio ${sport}\`.
 */
export const seedContent: ContentBundle = {
  people: people.people as ContentBundle['people'],
  questions: questions.questions as ContentBundle['questions'],
  matchdays: matchdays.matchdays,
}
`],
    ['tests/content.spec.ts', `import { validateContent } from '@ld/undisclosed-fee-core'
import { ${sport} } from '@ld/undisclosed-fee-core/editions/${sport}'
import { describe, expect, it } from 'vitest'
import { seedContent } from '../src'

describe('seed content', () => {
  it('passes the import checks', () => {
    expect(validateContent(seedContent, ${sport})).toEqual([])
  })

  // A missed day can be played late only once its questions are not today's again: rotate at least five days.
  it('rotates at least five matchdays', () => {
    expect(seedContent.matchdays.length).toBeGreaterThanOrEqual(5)
  })

  it('keeps every answer findable by three typed letters', () => {
    const names = seedContent.people.map(person => person.name)
    expect(names.every(name => name.trim().length >= 3)).toBe(true)
  })
})
`],
  ])
}
