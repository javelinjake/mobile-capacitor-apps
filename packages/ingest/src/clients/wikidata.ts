import type { PoliteHttp } from './http'

export const WIKIDATA_ENDPOINT = 'https://query.wikidata.org/sparql'

export type Binding = Record<string, string | undefined>

export interface WikidataClient {
  /** One SPARQL query. Entity addresses come back as bare ids such as "Q5794". */
  query: (sparql: string) => Promise<Binding[]>
}

interface SparqlJson { results: { bindings: Array<Record<string, { value: string }>> } }

const ENTITY = /^https?:\/\/www\.wikidata\.org\/entity\//

export function wikidataClient(http: PoliteHttp, endpoint = WIKIDATA_ENDPOINT): WikidataClient {
  return {
    async query(sparql) {
      const body = new URLSearchParams({ query: sparql }).toString()
      const result = await http.json<SparqlJson>(endpoint, { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Accept': 'application/sparql-results+json' } })
      return result.results.bindings.map(row => Object.fromEntries(Object.entries(row).map(([key, v]) => [key, v.value.replace(ENTITY, '')])))
    },
  }
}

/** `wd:Q1 wd:Q2` for a VALUES block, refusing anything that is not an item id. */
export function qids(ids: string[]): string {
  return ids.map((id) => {
    if (!/^Q\d+$/.test(id))
      throw new Error(`Not a Wikidata item id: ${id}`)
    return `wd:${id}`
  }).join(' ')
}

/** The year of a SPARQL time value such as "1992-08-01T00:00:00Z". */
export function yearOf(value: string | undefined): number | undefined {
  const match = /^(\d{4})-/.exec(value ?? '')
  return match ? Number(match[1]) : undefined
}
