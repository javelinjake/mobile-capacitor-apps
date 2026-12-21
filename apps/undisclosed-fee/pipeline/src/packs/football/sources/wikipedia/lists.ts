import type { Table } from '@ld/ingest/wikipedia'
import { findTemplate, links, plain, templateParams, wikitables } from '@ld/ingest/wikipedia'
import { years } from './infobox'

// What list pages say: who managed a side, who has played for a country and how often, and who was in a tournament
// squad. A table whose columns are not recognised is left alone: a wrong reading is worse than none.

export interface ManagerRow { target: string, start: number, end?: number, caretaker: boolean }
export interface CapsRow { target: string, caps: number, goals?: number }
export interface Coverage { rows: CapsRow[], /** Everyone with this many caps is listed. Null: the page does not say. */ min: number | null }
export interface SquadRow { nation: string, target: string, club?: string, caps?: number }

const NOT_A_PERSON = /^(?:File|Image|Category):|national .*team|football (?:association|federation|union|club)|\bF\.C\.|^List of /i

/** The first link in a cell that could be a person. */
const personIn = (cell: string) => links(cell).find(l => !NOT_A_PERSON.test(l.target))?.target

const column = (table: Table, wanted: RegExp, unwanted?: RegExp) => table.columns.findIndex(c => wanted.test(c) && !unwanted?.test(c))

function yearIn(cell: string) {
  const found = /\b(1[89]\d{2}|20\d{2})\b/.exec(plain(cell))
  return found ? Number(found[1]) : undefined
}

const MONTH = /\b(?:\d{1,2}(?:st|nd|rd|th)?\s+)?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b\.?(?:\s+\d{1,2}(?!\d),?)?/gi

/**
 * The spells in a tenure cell: "Aug. 1970 – May 1972", one a line or parted by commas. A spell with something after
 * its dash that is neither a year nor "present" is left out: read as it stands it would say they are still there.
 */
function tenures(cell: string): Array<{ start?: number, end?: number }> {
  return cell.split(/<br\s*\/?>|[\n,;/]| and /i).flatMap((part) => {
    const text = plain(part).replace(MONTH, ' ').replace(/\s+/g, ' ').trim()
    const spell = years(text)
    const after = /[–—-](.*)$/.exec(text)?.[1]?.trim() ?? ''
    const unread = spell.end === undefined && after !== '' && !/^(?:present|current|date|now)\b/i.test(after)
    return unread ? [] : [spell]
  })
}

export function parseManagers(text: string): ManagerRow[] {
  const out: ManagerRow[] = []
  for (const table of wikitables(text)) {
    const name = column(table, /\b(?:name|managers?|(?:head )?coach(?:es)?)\b/, /assistant|nationality/)
    const from = column(table, /\b(?:from|start(?:ed)?|appointed)\b/)
    const to = column(table, /\b(?:to|end(?:ed)?|until|left|departed)\b/, /from|appointed/)
    const period = column(table, /\b(?:tenure|period|years?|career|dates?|term)\b/, /birth|death/)
    if (name === -1 || (from === -1 && period === -1))
      continue
    for (const row of table.rows) {
      const target = personIn(row[name]!)
      if (!target)
        continue
      const caretaker = /\b(?:caretaker|interim)\b/i.test(row.join(' '))
      const spells = from !== -1
        ? [{ start: yearIn(row[from]!), end: to === -1 ? undefined : yearIn(row[to]!) }]
        : tenures(row[period]!)
      for (const spell of spells) {
        if (spell.start !== undefined)
          out.push({ target, start: spell.start, end: spell.end, caretaker })
      }
    }
  }
  return out
}

const WORDS: Record<string, number> = { 'one': 1, 'five': 5, 'ten': 10, 'fifteen': 15, 'twenty': 20, 'twenty-five': 25, 'fifty': 50 }

/** The fewest caps a page promises to list everyone from. */
export function coverageOf(text: string, captions: string[], rows: CapsRow[]): number | null {
  const lead = plain(text.slice(0, text.search(/\{\|/) + 1 || 6000))
  const said = `${captions.join(' . ')} . ${lead}`
  const number = String.raw`(\d{1,3}|one|five|ten|fifteen|twenty(?:-five)?|fifty)`
  const found = new RegExp(String.raw`(?:at least|minimum of)\s+${number}\s+(?:international\s+)?(?:caps?|appearances?|matches)`, 'i').exec(said)
    ?? new RegExp(String.raw`${number}\s+or\s+more\s+(?:international\s+)?(?:caps?|appearances?|matches)`, 'i').exec(said)
  if (found)
    return WORDS[found[1]!.toLowerCase()] ?? Number(found[1])
  if (/\b(?:all (?:the )?players|featuring all|players (?:that|who) have (?:ever )?played)\b/i.test(said))
    return 1
  // A long list that goes down to one cap lists everyone.
  return rows.length >= 300 && rows.some(r => r.caps === 1) ? 1 : null
}

function count(cell: string) {
  const found = /^(\d{1,3})(?!\d)/.exec(plain(cell).replace(/^\D*(?=\d)/, ''))
  return found ? Number(found[1]) : undefined
}

export function parseCaps(text: string): Coverage {
  const best = new Map<string, CapsRow>()
  const captions: string[] = []
  for (const table of wikitables(text)) {
    const name = column(table, /\b(?:players?|name)\b/)
    const caps = column(table, /\b(?:caps|appearances|apps)\b/, /world cup|euro|goal/)
    if (name === -1 || caps === -1)
      continue
    const goals = column(table, /\bgoals\b/, /caps|per|ratio/)
    captions.push(table.caption)
    for (const row of table.rows) {
      const target = personIn(row[name]!)
      const played = count(row[caps]!)
      if (!target || played === undefined || played < 1 || played > 300)
        continue
      const had = best.get(target)
      const scored = goals === -1 ? undefined : count(row[goals]!)
      // A page may rank the same people several ways: the fullest figure stands.
      best.set(target, { target, caps: Math.max(played, had?.caps ?? 0), goals: scored ?? had?.goals })
    }
  }
  const rows = [...best.values()]
  return { rows, min: coverageOf(text, captions, rows) }
}

/** Squads as tournament pages give them: a heading for each country, then a template a player. */
export function parseSquads(text: string): SquadRow[] {
  const out: SquadRow[] = []
  let nation = ''
  for (const line of text.split('\n')) {
    const heading = /^(={2,4})([^=]+)\1\s*$/.exec(line)
    if (heading)
      nation = plain(heading[2]!.trim())
    const body = findTemplate(line, /^(?:nat fs (?:g |r )?player|national football squad player)$/i)
    if (body === null)
      continue
    const params = templateParams(body)
    const target = links(params.get('name') ?? '')[0]?.target
    if (!target || !nation)
      continue
    const caps = /^\d+/.exec(plain(params.get('caps') ?? ''))
    out.push({ nation, target, club: links(params.get('club') ?? '')[0]?.target, caps: caps ? Number(caps[0]) : undefined })
  }
  return out
}
