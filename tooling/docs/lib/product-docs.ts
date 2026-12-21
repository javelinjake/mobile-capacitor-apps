import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'

/**
 * The product documents (docs/products/<app>/): one folder per app, the same sections in each. The README of each
 * app holds a generated index of what is in them, between two markers, and so does docs/products/README.md for every
 * app. Nothing here writes a file: `docs-index.ts` compares the text built here with what is on disk.
 */

export const STATUSES = ['proposed', 'agreed', 'building', 'built', 'dropped'] as const
export type Status = (typeof STATUSES)[number]
export const SIZES = ['small', 'medium', 'large'] as const
export type Size = (typeof SIZES)[number]
export const SECTIONS = ['changes', 'health', 'playtests', 'research', 'reference', 'archive'] as const
/** A health check's verdict, on its `Result:` line. */
export const RESULTS = ['pass', 'blocked', 'partial'] as const
export type Section = (typeof SECTIONS)[number]

export const START = '<!-- docs:index -->'
export const END = '<!-- /docs:index -->'

export interface DocEntry {
  section: Section
  /** Relative to the app's folder, with forward slashes. */
  file: string
  title: string
  /** From a YYYY-MM-DD prefix on the file or its folder. */
  date: string | null
  status: Status | null
  size: Size | null
  summary: string
  /** Lower comes first among changes of one status. */
  priority: number
}

export interface Problem {
  file: string
  message: string
}

const DEFAULT_PRIORITY = 100

/** The value from `list` that `text` names (any case), or null. */
function oneOf<T extends string>(list: readonly T[], text: string | undefined): T | null {
  return list.find(item => item === text?.toLowerCase()) ?? null
}

/** Reads a document's title (the first `# ` line) and its `Status`, `Size`, `Summary` and `Priority` lines. */
export function parseDoc(section: Section, file: string, text: string): { entry: DocEntry, problems: Problem[] } {
  const lines = text.split('\n')
  const heading = lines.find(line => line.startsWith('# '))
  const fields: Record<string, string> = {}
  for (const line of lines.slice(0, 25)) {
    const match = /^(Status|Size|Summary|Priority|Result):(.*)$/i.exec(line)
    const value = match?.[2].trim()
    if (match && value && !(match[1].toLowerCase() in fields))
      fields[match[1].toLowerCase()] = value
  }
  const date = file.split('/').reverse().map(part => /^(\d{4}-\d{2}-\d{2})/.exec(part)?.[1]).find(Boolean) ?? null
  const status = oneOf(STATUSES, fields.status)
  const size = oneOf(SIZES, fields.size)
  const priority = Number(fields.priority)
  const entry: DocEntry = {
    section,
    file,
    title: heading ? heading.slice(2).trim() : basename(file, '.md'),
    date,
    status,
    size,
    summary: fields.summary ?? (section === 'health' && fields.result ? `Result: ${fields.result}` : ''),
    priority: Number.isFinite(priority) && fields.priority !== undefined ? priority : DEFAULT_PRIORITY,
  }

  const problems: Problem[] = []
  const bad = (message: string) => problems.push({ file, message })
  if (section === 'changes' || section === 'archive') {
    if (!status)
      bad(`needs a "Status:" line: ${STATUSES.join(', ')}`)
    if (!entry.summary)
      bad('needs a "Summary:" line: one sentence')
  }
  if (section === 'changes') {
    if (!size)
      bad(`needs a "Size:" line: ${SIZES.join(', ')}`)
    if (status === 'built' || status === 'dropped')
      bad(`is ${status}: move it to archive/`)
  }
  if (section === 'health') {
    if (!/^health\/\d{4}-\d{2}-\d{2}\.md$/.test(file))
      bad('a health check is named for its date: health/YYYY-MM-DD.md')
    if (!oneOf(RESULTS, fields.result))
      bad(`needs a "Result:" line: ${RESULTS.join(', ')}`)
  }
  if (section === 'archive' && status && status !== 'built' && status !== 'dropped')
    bad(`is in archive/ but its status is ${status}: archive holds built and dropped changes`)
  return { entry, problems }
}

/** Every Markdown file under `dir`, as paths relative to `base`. The `notes` folders of a research report are left out. */
function markdownFiles(dir: string, base: string): string[] {
  if (!existsSync(dir))
    return []
  return readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((item) => {
      const path = `${base}/${item.name}`
      if (item.isDirectory())
        return item.name === 'notes' || item.name === 'node_modules' ? [] : markdownFiles(join(dir, item.name), path)
      return item.name.endsWith('.md') ? [path] : []
    })
}

/** Everything filed under one app's folder, and what is wrong with it. */
export function scanApp(appDir: string): { entries: DocEntry[], problems: Problem[] } {
  const entries: DocEntry[] = []
  const problems: Problem[] = []
  for (const section of SECTIONS) {
    for (const file of markdownFiles(join(appDir, section), section)) {
      const parsed = parseDoc(section, file, readFileSync(join(appDir, file), 'utf8'))
      entries.push(parsed.entry)
      problems.push(...parsed.problems)
    }
  }
  return { entries, problems }
}

const byDateNewest = (a: DocEntry, b: DocEntry) => (b.date ?? '').localeCompare(a.date ?? '') || a.file.localeCompare(b.file)
const byPriority = (a: DocEntry, b: DocEntry) => a.priority - b.priority || a.file.localeCompare(b.file)

const cell = (text: string) => text.replace(/\|/g, '\\|')
const link = (entry: DocEntry, prefix = '') => `[${cell(entry.title)}](${prefix}${encodeURI(entry.file)})`

function table(heads: string[], rows: string[][]) {
  return [`| ${heads.join(' | ')} |`, `| ${heads.map(() => '---').join(' | ')} |`, ...rows.map(row => `| ${row.join(' | ')} |`)].join('\n')
}

/** The index of one app's documents: what is being built, what is proposed, then everything filed. */
export function renderAppIndex(entries: readonly DocEntry[]): string {
  const of = (section: Section) => entries.filter(entry => entry.section === section)
  const changes = of('changes')
  const now = changes.filter(entry => entry.status === 'building' || entry.status === 'agreed')
    .sort((a, b) => Number(b.status === 'building') - Number(a.status === 'building') || byPriority(a, b))
  const proposed = changes.filter(entry => entry.status === 'proposed').sort(byPriority)
  const parts: string[] = []
  const changeRows = (list: DocEntry[]) => list.map(entry => [link(entry), entry.status ?? '', entry.size ?? '', cell(entry.summary)])
  if (now.length > 0)
    parts.push(`## Now\n\n${table(['Change', 'Status', 'Size', 'Summary'], changeRows(now))}`)
  if (proposed.length > 0)
    parts.push(`## Proposed\n\n${table(['Change', 'Status', 'Size', 'Summary'], changeRows(proposed))}`)
  const filed = (title: string, section: Section, sort: (a: DocEntry, b: DocEntry) => number) => {
    const list = of(section).sort(sort)
    if (list.length > 0)
      parts.push(`## ${title}\n\n${table(['Document', 'Date', 'Summary'], list.map(entry => [link(entry), entry.date ?? '', cell(entry.summary)]))}`)
  }
  filed('Health checks', 'health', byDateNewest)
  filed('Playtests', 'playtests', byDateNewest)
  filed('Research', 'research', byDateNewest)
  filed('Reference', 'reference', (a, b) => a.file.localeCompare(b.file))
  const archive = of('archive').sort(byDateNewest)
  if (archive.length > 0)
    parts.push(`## Archive\n\n${table(['Change', 'Status', 'Date', 'Summary'], archive.map(entry => [link(entry), entry.status ?? '', entry.date ?? '', cell(entry.summary)]))}`)
  return parts.length > 0 ? parts.join('\n\n') : 'Nothing filed yet.'
}

/** The table of every app, for docs/products/README.md. */
export function renderProductsIndex(apps: ReadonlyArray<{ slug: string, entries: readonly DocEntry[] }>): string {
  const count = (entries: readonly DocEntry[], section: Section, ...statuses: Status[]) =>
    entries.filter(entry => entry.section === section && (statuses.length === 0 || (entry.status !== null && statuses.includes(entry.status)))).length
  return table(
    ['App', 'Last health check', 'Building or agreed', 'Proposed', 'Playtests', 'Research', 'Reference', 'Archived'],
    apps.map(({ slug, entries }) => [
      `[${slug}](${slug}/README.md)`,
      entries.filter(entry => entry.section === 'health').sort(byDateNewest)[0]?.date ?? 'none',
      String(count(entries, 'changes', 'building', 'agreed')),
      String(count(entries, 'changes', 'proposed')),
      String(count(entries, 'playtests')),
      String(count(entries, 'research')),
      String(count(entries, 'reference')),
      String(count(entries, 'archive')),
    ]),
  )
}

/** The README with the text between the markers replaced, or null when the markers are not there. */
export function splice(readme: string, block: string): string | null {
  const start = readme.indexOf(START)
  const end = readme.indexOf(END)
  if (start === -1 || end === -1 || end < start)
    return null
  return `${readme.slice(0, start + START.length)}\n\n${block}\n\n${readme.slice(end)}`
}

export interface Built {
  problems: Problem[]
  /** Each README as it should be, by path relative to the products folder. */
  outputs: Array<{ file: string, text: string }>
}

/** Builds every README's index from the folders under `productsDir`. Apps are the folders not starting with `_` or `.`. */
export function buildProducts(productsDir: string): Built {
  const problems: Problem[] = []
  const outputs: Built['outputs'] = []
  const apps: Array<{ slug: string, entries: DocEntry[] }> = []
  const slugs = readdirSync(productsDir, { withFileTypes: true })
    .filter(item => item.isDirectory() && !item.name.startsWith('_') && !item.name.startsWith('.'))
    .map(item => item.name)
    .sort()
  const put = (file: string, block: string) => {
    const path = join(productsDir, file)
    const readme = existsSync(path) ? readFileSync(path, 'utf8') : null
    const text = readme === null ? null : splice(readme, block)
    if (text === null)
      problems.push({ file, message: readme === null ? 'is missing' : `needs ${START} and ${END} where the index goes` })
    else
      outputs.push({ file, text })
  }
  for (const slug of slugs) {
    const scanned = scanApp(join(productsDir, slug))
    apps.push({ slug, entries: scanned.entries })
    problems.push(...scanned.problems.map(problem => ({ ...problem, file: `${slug}/${problem.file}` })))
    put(`${slug}/README.md`, renderAppIndex(scanned.entries))
  }
  put('README.md', renderProductsIndex(apps))
  return { problems, outputs }
}
