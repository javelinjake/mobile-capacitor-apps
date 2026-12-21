import { around, findTemplate, links, plain, templateParams } from '@ld/ingest/wikipedia'

// English Wikipedia's "Infobox football biography": a person's senior clubs, national sides and managerial career as
// numbered rows of years, team, appearances and goals. This reads those rows and nothing else of the article.

export interface Spell {
  /** The article the row links to. A row with no link, or more than one, names nothing certain and is left out. */
  target: string
  label: string
  start?: number
  end?: number
  /** League appearances and goals, by the infobox's convention. */
  apps?: number
  goals?: number
  loan: boolean
  /** What the row says beside the link, in lower case: "loan", "caretaker", "assistant". */
  note: string
}

export interface Career {
  /** YYYY-MM-DD. */
  born?: string
  clubs: Spell[]
  national: Spell[]
  managed: Spell[]
}

const INFOBOX = /^Infobox (?:football biography|soccer biography|footballer|football player|soccer player)(?: 2)?$/i

/** "1981–1986", "1999", "2019–", "–1956", "1998–99". Anything else has no years to give. */
export function years(value: string): { start?: number, end?: number } {
  const text = plain(value)
  const range = /(\d{4})?\s*[–—-]\s*(\d{4}|\d{2}(?!\d))?/.exec(text)
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : undefined
    let end = range[2] ? Number(range[2]) : undefined
    if (end !== undefined && end < 100 && start !== undefined) {
      end += Math.floor(start / 100) * 100
      if (end < start)
        end += 100
    }
    return { start, end: end !== undefined && end >= 1850 ? end : undefined }
  }
  const single = /\b(1[89]\d{2}|20\d{2})\b/.exec(text)
  return single ? { start: Number(single[1]), end: Number(single[1]) } : {}
}

/** "560", "(1)", "46" inside a link. Not "?" or "~". */
function count(value: string | undefined): number | undefined {
  const digits = /^\(?(\d{1,4})\)?\+?$/.exec(plain(value ?? ''))
  return digits ? Number(digits[1]) : undefined
}

/**
 * Words that mean a side other than the senior men's one. A row is left out when its label has one and the article it
 * links to does not: "[[Italy national football team|Italy Olympic]]" goes, "[[Boca Juniors]]" stays.
 */
const NOT_SENIOR_WORD = /\b(?:U-?\d{2}|under[- ]?\d{2}|reserves?|youth|academy|juniors?|schools?|amateurs?|olympic|women|ladies)\b/i
const NOT_SENIOR_SUFFIX = /\s(?:B|C|II|III)$/
export const notSenior = (name: string) => NOT_SENIOR_WORD.test(name) || NOT_SENIOR_SUFFIX.test(name)

function rows(params: Map<string, string>, team: string, yearsKey: string, capsKey?: string, goalsKey?: string): Spell[] {
  const numbers = [...params.keys()].map(k => new RegExp(`^${team}(\\d+)$`).exec(k)?.[1]).filter(n => n !== undefined).map(Number).sort((a, b) => a - b)
  const spells: Spell[] = []
  for (const n of numbers) {
    const value = params.get(`${team}${n}`)!
    const linked = links(value)
    if (linked.length !== 1)
      continue
    const link = linked[0]!
    const beside = around(value)
    const note = beside.replace(/[→()[\]]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase()
    if (notSenior(link.label) && !notSenior(link.target))
      continue
    spells.push({
      target: link.target,
      label: link.label,
      ...years(params.get(`${yearsKey}${n}`) ?? ''),
      apps: capsKey ? count(params.get(`${capsKey}${n}`)) : undefined,
      goals: goalsKey ? count(params.get(`${goalsKey}${n}`)) : undefined,
      loan: /→/.test(beside) || /\bloan\b/.test(note),
      note,
    })
  }
  return spells
}

function birthDate(value: string | undefined): string | undefined {
  const template = findTemplate(value ?? '', /^birth[ -]date/i)
  if (!template)
    return undefined
  const numbers = template.split('|').slice(1).map(p => p.trim()).filter(p => /^\d{1,4}$/.test(p)).map(Number)
  const [year, month, day] = numbers
  if (!year || !month || !day || year < 1800 || month > 12 || day > 31)
    return undefined
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/** The career in an article's football infobox, or null when the article has none. */
export function parseCareer(wikitext: string): Career | null {
  const body = findTemplate(wikitext, INFOBOX)
  if (body === null)
    return null
  const params = templateParams(body)
  return {
    born: birthDate(params.get('birthdate')),
    clubs: rows(params, 'clubs', 'years', 'caps', 'goals'),
    national: rows(params, 'nationalteam', 'nationalyears', 'nationalcaps', 'nationalgoals'),
    managed: rows(params, 'managerclubs', 'manageryears'),
  }
}

const IN_CHARGE = /\b(?:player[- ]?manager|manager|head coach|joint|co-manager|caretaker|interim|temporary|acting|player|and)\b/g

/**
 * Whether a managerial row means the person ran the side. The infobox lists assistants, coaches and youth roles in
 * the same rows, marked only by a note, so a note is read strictly: one made of nothing but the words for being in
 * charge counts, and any other word ("assistant", "coach", "U21") means the row is left out.
 */
export function inCharge(note: string): 'manager' | 'caretaker' | null {
  if (note.replace(IN_CHARGE, ' ').replace(/[^a-z0-9]+/g, '') !== '')
    return null
  return /\b(?:caretaker|interim|temporary|acting)\b/.test(note) ? 'caretaker' : 'manager'
}
