import type { Facts } from './facts'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { wikimediaHttp } from '@ld/ingest/wikipedia'
import { BOSSES } from './bosses'

// How widely known each answer is: the number of Wikipedia language editions with an article on it, read from
// Wikidata (public domain), fifty English titles at a time. Each title also keeps the article it redirects to, so two
// tables linking one driver by different titles still name one person. Saved to `generator/fame.json`, committed, so
// the seed builds offline. Run after `facts`; it only asks for titles it does not have yet.
//
//   pnpm --filter @ld/undisclosed-fee-motorsport-content fame

const API = 'https://www.wikidata.org/w/api.php'
const WIKIPEDIA = 'https://en.wikipedia.org/w/api.php'
const FILE = path.resolve(import.meta.dirname, 'fame.json')

/** English title → [the article it resolves to, language editions]. */
export type Fame = Record<string, [string, number]>

export function readFame(): Fame {
  return existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) as Fame : {}
}

/** Saved after every batch, so a run cut short by rate limits picks up where it stopped. One title per line. */
function save(fame: Fame) {
  const lines = Object.entries(fame).sort(([a], [b]) => a.localeCompare(b)).map(([title, value]) => `  ${JSON.stringify(title)}: ${JSON.stringify(value)}`)
  writeFileSync(FILE, `{\n${lines.join(',\n')}\n}\n`)
}

// Spaced out and backed off by the shared Wikimedia client, which waits out a 429 itself.
const http = wikimediaHttp(process.env, line => console.log(`  ${line}`), 'quiz-content-builder/0.1')
const getJson = <T>(api: string, params: Record<string, string>): Promise<T> => http.json<T>(`${api}?${new URLSearchParams({ format: 'json', ...params })}`)

/** Language editions per English title. Titles that redirect are followed; the answer is kept under the title asked. */
async function sitelinks(titles: string[]): Promise<Fame> {
  const query = await getJson<{ query?: { redirects?: { from: string, to: string }[], normalized?: { from: string, to: string }[], pages?: Record<string, { title: string, pageprops?: { wikibase_item?: string } }> } }>(
    WIKIPEDIA,
    { action: 'query', redirects: '1', prop: 'pageprops', ppprop: 'wikibase_item', titles: titles.join('|') },
  )
  const renamed = new Map<string, string>()
  for (const step of [...(query.query?.normalized ?? []), ...(query.query?.redirects ?? [])])
    renamed.set(step.from, step.to)
  const itemOf = new Map<string, string>()
  for (const page of Object.values(query.query?.pages ?? {})) {
    if (page.pageprops?.wikibase_item)
      itemOf.set(page.title, page.pageprops.wikibase_item)
  }
  const ids = [...new Set(itemOf.values())]
  const entities = ids.length
    ? (await getJson<{ entities?: Record<string, { sitelinks?: Record<string, unknown> }> }>(API, { action: 'wbgetentities', props: 'sitelinks', ids: ids.join('|') })).entities ?? {}
    : {}
  const editions = (id: string) => Object.keys(entities[id]?.sitelinks ?? {}).filter(site => /^[a-z_]+wiki$/.test(site) && !['commonswiki', 'specieswiki', 'metawiki'].includes(site)).length
  const found: Fame = {}
  for (const title of titles) {
    let target = title
    for (let hop = 0; hop < 3 && renamed.has(target); hop++)
      target = renamed.get(target)!
    const id = itemOf.get(target)
    found[title] = [target, id ? editions(id) : 0]
  }
  return found
}

async function main() {
  const facts = JSON.parse(readFileSync(path.resolve(import.meta.dirname, 'facts.json'), 'utf8')) as Facts
  const fame = readFame()
  const wanted = new Set<string>([
    ...facts.drivers.map(row => row.driver.article),
    ...facts.teams.map(row => row.team.article),
    ...facts.races.flatMap(race => [race.team.article, race.circuit.article, ...race.winners.map(w => w.article), ...race.pole.map(p => p.article)]),
    ...facts.entries.flatMap(entry => [entry.driver.article, entry.team.article]),
    ...facts.driverChampions.flatMap(c => [c.driver.article, c.team.article]),
    ...facts.teamChampions.map(c => c.team.article),
    ...facts.circuits.map(row => row.circuit.article),
    ...BOSSES.map(boss => boss.article),
  ])
  const missing = [...wanted].filter(title => !(title in fame))
  for (let i = 0; i < missing.length; i += 50) {
    const batch = missing.slice(i, i + 50)
    Object.assign(fame, await sitelinks(batch))
    save(fame)
    console.log(`fame: ${Math.min(i + 50, missing.length)} of ${missing.length}`)
  }
  save(fame)
}

if (import.meta.main)
  void main()
