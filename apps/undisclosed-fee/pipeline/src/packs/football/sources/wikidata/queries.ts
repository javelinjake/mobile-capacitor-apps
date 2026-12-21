import type { WikidataClient } from '@ld/ingest'
import { qids } from '@ld/ingest'

// Every query is bounded by a club, a team or a list of ids: Wikidata's service stops a query at 60 seconds.

const LANG = '"en", "mul"'

function english(item: string, label: string) {
  return `OPTIONAL { ${item} rdfs:label ?en FILTER(LANG(?en) = "en") }
  OPTIONAL { ${item} rdfs:label ?mul FILTER(LANG(?mul) = "mul") }
  BIND(COALESCE(?en, ?mul) AS ${label})`
}

const aliases = (item: string) => `OPTIONAL { ${item} (skos:altLabel|wdt:P1449) ?alias FILTER(LANG(?alias) IN (${LANG})) }`

const article = (item: string) => `OPTIONAL { ?page schema:about ${item} ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?article }`

/** Everyone with a membership statement for a team, a row per statement. */
export function squad(team: string) {
  return `SELECT ?person ?start ?end ?apps ?goals ?acquisition WHERE {
  ?person p:P54 ?s . ?s ps:P54 ${qids([team])} .
  ?person wdt:P31 wd:Q5 .
  OPTIONAL { ?s pq:P580 ?start } OPTIONAL { ?s pq:P582 ?end }
  OPTIONAL { ?s pq:P1350 ?apps } OPTIONAL { ?s pq:P1351 ?goals }
  OPTIONAL { ?s pq:P1642 ?acquisition }
}`
}

export function personDetails(ids: string[]) {
  return `SELECT ?person (SAMPLE(?name) AS ?label) (GROUP_CONCAT(DISTINCT ?alias; separator="|") AS ?aliases)
  (SAMPLE(?born) AS ?birth) (GROUP_CONCAT(DISTINCT STRAFTER(STR(?forSport), "entity/"); separator="|") AS ?sport)
  (GROUP_CONCAT(DISTINCT STRAFTER(STR(?nation), "entity/"); separator="|") AS ?citizen) (SAMPLE(?article_) AS ?article) (SAMPLE(?links) AS ?sitelinks) WHERE {
  VALUES ?person { ${qids(ids)} }
  ${english('?person', '?name')}
  ${aliases('?person')}
  OPTIONAL { ?person wikibase:sitelinks ?links }
  OPTIONAL { ?person wdt:P569 ?born }
  OPTIONAL { ?person wdt:P1532 ?forSport }
  OPTIONAL { ?person wdt:P27 ?nation }
  ${article('?person').replace('?article }', '?article_ }')}
} GROUP BY ?person`
}

/** Recorded as female (P21). */
export const FEMALE = 'Q6581072'

/**
 * Which of these people get no playing spell at the scope's clubs and national teams, which are men's sides:
 * - people Wikidata gives occupations, none of them in football. A singer who once had a trial is not an answer anyone
 *   means, and their fame from everything else would make them the obvious one;
 * - women. A spell of theirs at a men's club is nearly always the club's women's side recorded against the club, and a
 *   question about the men's club does not mean them.
 */
export function outsiders(ids: string[]) {
  return `SELECT DISTINCT ?person WHERE {
  VALUES ?person { ${qids(ids)} }
  { ?person wdt:P21 wd:${FEMALE} }
  UNION
  { ?person wdt:P106 [] .
    FILTER NOT EXISTS { ?person wdt:P106 wd:Q937857 }
    FILTER NOT EXISTS { ?person wdt:P106 wd:Q628099 } }
}`
}

export function thingDetails(ids: string[]) {
  return `SELECT ?item (SAMPLE(?name) AS ?label) (GROUP_CONCAT(DISTINCT ?alias; separator="|") AS ?aliases)
  (SAMPLE(?article_) AS ?article) (SAMPLE(STRAFTER(STR(?in), "entity/")) AS ?country) (SAMPLE(?links) AS ?sitelinks) WHERE {
  VALUES ?item { ${qids(ids)} }
  ${english('?item', '?name')}
  ${aliases('?item')}
  OPTIONAL { ?item wdt:P17 ?in }
  OPTIONAL { ?item wikibase:sitelinks ?links }
  ${article('?item').replace('?article }', '?article_ }')}
} GROUP BY ?item`
}

/** A club's grounds and leagues, past and present. */
export function clubLinks(club: string) {
  return `SELECT ?link ?value ?start ?end WHERE {
  VALUES (?property ?statement ?link) { (p:P115 ps:P115 "ground") (p:P118 ps:P118 "league") }
  ${qids([club])} ?property ?s . ?s ?statement ?value .
  OPTIONAL { ?s pq:P580 ?start } OPTIONAL { ?s pq:P582 ?end }
}`
}

/** The club's head coaches, from the club's statements and from the coaches' own. */
export function clubCoaches(club: string) {
  return `SELECT ?person ?club ?start ?end WHERE {
  BIND(${qids([club])} AS ?club)
  { ?club p:P286 ?s . ?s ps:P286 ?person } UNION { ?person p:P6087 ?s . ?s ps:P6087 ?club }
  ?person wdt:P31 wd:Q5 .
  OPTIONAL { ?s pq:P580 ?start } OPTIONAL { ?s pq:P582 ?end }
}`
}

/** Every association football club these people have coached, anywhere. */
export function coachingCareers(ids: string[]) {
  return `SELECT ?person ?club ?start ?end WHERE {
  VALUES ?person { ${qids(ids)} }
  { ?club p:P286 ?s . ?s ps:P286 ?person } UNION { ?person p:P6087 ?s . ?s ps:P6087 ?club }
  ?club wdt:P31/wdt:P279* wd:Q476028 .
  OPTIONAL { ?s pq:P580 ?start } OPTIONAL { ?s pq:P582 ?end }
}`
}

/** Which of these are people, 200 a query. */
export async function humansAmong(client: WikidataClient, ids: string[]): Promise<Set<string>> {
  const out = new Set<string>()
  for (let at = 0; at < ids.length; at += 200)
    (await client.query(`SELECT ?person WHERE { VALUES ?person { ${qids(ids.slice(at, at + 200))} } ?person wdt:P31 wd:Q5 }`)).forEach(row => out.add(row.person!))
  return out
}
