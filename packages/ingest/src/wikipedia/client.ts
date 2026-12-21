import type { PoliteHttp } from '../clients/http'
import { politeHttp } from '../clients/http'

// English Wikipedia through MediaWiki's own interface: articles' wikitext by title (fifty leads or ten whole pages a
// request), which Wikidata item an article is, and a page as Wikipedia renders it, for its tables. No page is crawled.
// Nothing here knows about any sport.

export const ENDPOINT = 'https://en.wikipedia.org/w/api.php'
/** The most titles one request may name. */
export const MAX_TITLES = 50

interface ApiPage {
  title: string
  pageprops?: { wikibase_item?: string }
  revisions?: Array<{ revid: number, timestamp?: string, slots?: { main?: { content?: string } } }>
}

interface ApiAnswer {
  continue?: Record<string, string>
  error?: { code: string, info: string }
  query?: { normalized?: Array<{ from: string, to: string }>, redirects?: Array<{ from: string, to: string }>, pages?: ApiPage[] }
}

export interface Lead {
  /** The article's title now, after any redirect. */
  title: string
  qid?: string
  revision?: number
  /** The day that revision was saved, YYYY-MM-DD: what a total in it is true as of. */
  asOf?: string
  /** The wikitext asked for: the lead above the first heading, or the whole article. */
  text?: string
}

export interface RenderedPage {
  /** The title Wikipedia answered with, after redirects. */
  title: string
  revid: number
  /** The page's HTML as Wikipedia renders it: templates expanded, so its tables are whole (see `html-tables.ts`). */
  html: string
}

/**
 * Polite HTTP for Wikimedia's services. With a contact address (`PIPELINE_CONTACT`) in the User-Agent, as Wikimedia
 * asks of busy clients, requests go one a second; without, one every seven. The User-Agent names nothing else.
 */
export function wikimediaHttp(env: Record<string, string | undefined>, log: (line: string) => void, tool = 'quiz-question-pipeline/0.1'): PoliteHttp {
  const contact = env.PIPELINE_CONTACT
  return politeHttp({
    userAgent: `${tool} (${contact ?? 'offline research tool'})`,
    minIntervalMs: contact ? 1000 : 7000,
    log,
  })
}

export interface WikipediaClient {
  /** Each article's lead, keyed by the title asked for. Titles with no article are absent. */
  leads: (titles: string[]) => Promise<Map<string, Lead>>
  /** Each whole article, keyed by the title asked for. For list pages: far bigger than a lead. */
  pages: (titles: string[]) => Promise<Map<string, Lead>>
  /** Each article's Wikidata item, keyed by the title asked for, redirects followed. */
  items: (titles: string[]) => Promise<Map<string, string>>
  /** As `items`, with each article's title after any redirect. */
  resolve: (titles: string[]) => Promise<Map<string, { qid: string, title: string }>>
}

interface ParseAnswer {
  parse?: { title: string, revid: number, text: string }
  error?: { info: string }
}

/** Whole articles a request: list pages run to hundreds of kilobytes. */
const PAGES_AT_ONCE = 10

const chunks = <T>(items: T[], size: number): T[][] => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size))

export function wikipediaClient(http: PoliteHttp, endpoint = ENDPOINT): WikipediaClient {
  /** One query for up to fifty titles, followed through its continuations. */
  async function ask(titles: string[], props: Record<string, string>): Promise<Map<string, Lead>> {
    const pages = new Map<string, Lead>()
    const renamed = new Map<string, string>()
    let more: Record<string, string> | undefined = {}
    while (more) {
      const body: string = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', titles: titles.join('|'), ...props, ...more }).toString()
      const answer: ApiAnswer = await http.json<ApiAnswer>(endpoint, { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })
      if (answer.error)
        throw new Error(`Wikipedia: ${answer.error.info}`)
      for (const step of [...answer.query?.normalized ?? [], ...answer.query?.redirects ?? []])
        renamed.set(step.from, step.to)
      for (const page of answer.query?.pages ?? []) {
        const had: Lead = pages.get(page.title) ?? { title: page.title }
        const revision = page.revisions?.[0]
        pages.set(page.title, {
          title: page.title,
          qid: page.pageprops?.wikibase_item ?? had.qid,
          revision: revision?.revid ?? had.revision,
          text: revision?.slots?.main?.content ?? had.text,
          ...revision?.timestamp ? { asOf: revision.timestamp.slice(0, 10) } : had.asOf ? { asOf: had.asOf } : {},
        })
      }
      more = answer.continue
    }
    const out = new Map<string, Lead>()
    for (const asked of titles) {
      let title = asked
      // A title can be tidied and then redirected; a loop of redirects is not followed for ever.
      for (let hops = 0; renamed.has(title) && hops < 5; hops++)
        title = renamed.get(title)!
      const page = pages.get(title)
      if (page)
        out.set(asked, page)
    }
    return out
  }

  async function read(titles: string[], size: number, more: Record<string, string> = {}): Promise<Map<string, Lead>> {
    const out = new Map<string, Lead>()
    for (const batch of chunks([...new Set(titles)], size)) {
      const found = await ask(batch, { prop: 'revisions|pageprops', ppprop: 'wikibase_item', rvprop: 'content|ids|timestamp', rvslots: 'main', ...more })
      found.forEach((lead, title) => out.set(title, lead))
    }
    return out
  }

  async function resolve(titles: string[]) {
    const out = new Map<string, { qid: string, title: string }>()
    for (const batch of chunks([...new Set(titles)], MAX_TITLES)) {
      const found = await ask(batch, { prop: 'pageprops', ppprop: 'wikibase_item' })
      found.forEach((lead, asked) => lead.qid && out.set(asked, { qid: lead.qid, title: lead.title }))
    }
    return out
  }

  return {
    leads: titles => read(titles, MAX_TITLES, { rvsection: '0' }),
    pages: titles => read(titles, PAGES_AT_ONCE),
    resolve,
    items: async titles => new Map([...await resolve(titles)].map(([asked, found]) => [asked, found.qid])),
  }
}

/** One page as Wikipedia renders it, redirects followed: for tables that templates build (`html-tables.ts`). */
export async function renderedPage(http: PoliteHttp, title: string, endpoint = ENDPOINT): Promise<RenderedPage> {
  const body = new URLSearchParams({ action: 'parse', format: 'json', formatversion: '2', redirects: '1', prop: 'text|revid', page: title }).toString()
  const answer = await http.json<ParseAnswer>(endpoint, { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })
  if (!answer.parse)
    throw new Error(`${title}: ${answer.error?.info ?? 'no page'}`)
  return { title: answer.parse.title, revid: answer.parse.revid, html: answer.parse.text }
}
