import type { Table } from '@ld/ingest/wikipedia'
import type { Topic } from '@ld/undisclosed-fee-core'
import { links, plain, stripped, wikitables } from '@ld/ingest/wikipedia'

// Awards, finals and hosts: pages with one table that says who won, played or staged something, year by year. Each
// honour below becomes one question, and is read again whenever the pages are, so a new winner arrives by itself.

export type HonourAnswers = 'player' | 'manager' | 'club' | 'stadium' | 'country'

export interface HonourSpec {
  id: string
  title: string
  answers: HonourAnswers
  /** The columns that name members. The page's table is the first with all of them. */
  members: RegExp[]
  /** Only rows whose cell in this column matches. */
  only?: { column: RegExp, is: RegExp }
  /** Cells that name no one place, to pass over. The prompt must say what is left out. */
  skip?: RegExp
  /** A column that is empty until the thing has happened. */
  happened?: RegExp
  prompt: string
  topic: Topic
  /** The hand-kept list asking the same thing. Once a person has checked that list, it is the one asked. */
  replaces?: string
}

const BALLON: Pick<HonourSpec, 'title' | 'answers' | 'members' | 'topic'> = { title: 'Ballon d\'Or', answers: 'player', members: [/^player/], topic: 'european-nights' }
const EUROPEAN_CUP: Pick<HonourSpec, 'title' | 'topic'> = { title: 'List of European Cup and UEFA Champions League finals', topic: 'european-nights' }
const EUROPA: Pick<HonourSpec, 'title' | 'answers' | 'topic'> = { title: 'List of UEFA Cup and Europa League finals', answers: 'club', topic: 'european-nights' }
const FA_CUP: typeof EUROPA = { title: 'List of FA Cup finals', answers: 'club', topic: 'england' }
const LEAGUE_CUP: typeof EUROPA = { title: 'List of EFL Cup finals', answers: 'club', topic: 'england' }

export const HONOURS: HonourSpec[] = [
  { ...BALLON, id: 'ballon-dor-winners', only: { column: /^rank/, is: /^1(?:st)?\b/ }, prompt: 'Name a player who has won the Ballon d\'Or', replaces: 'ballon-dor-winners' },
  { ...BALLON, id: 'ballon-dor-podium', only: { column: /^rank/, is: /^[123](?:st|nd|rd)?\b/ }, prompt: 'Name a player who has finished in the top three for the Ballon d\'Or' },
  { id: 'golden-shoe', title: 'European Golden Shoe', answers: 'player', members: [/^player/], prompt: 'Name a player who has won the European Golden Shoe', topic: 'european-nights' },
  { id: 'golden-boy', title: 'Golden Boy (award)', answers: 'player', members: [/^winner/], prompt: 'Name a player who has won the Golden Boy award', topic: 'european-nights' },
  { id: 'premier-league-golden-boot', title: 'Premier League Golden Boot', answers: 'player', members: [/^player/], prompt: 'Name a player who has won the Premier League Golden Boot', topic: 'premier-league', replaces: 'premier-league-golden-boot' },
  { id: 'world-cup-golden-boot', title: 'FIFA World Cup', answers: 'player', members: [/^golden boot/], prompt: 'Name a player who has won the Golden Boot at a World Cup', topic: 'world-cups', replaces: 'world-cup-golden-boot' },
  { id: 'fwa-footballer-of-the-year', title: 'FWA Footballer of the Year', answers: 'player', members: [/^player/], prompt: 'Name a player who has been the football writers\' Footballer of the Year in England', topic: 'england', replaces: 'fwa-footballer-of-the-year' },
  { id: 'pfa-players-player', title: 'PFA Players\' Player of the Year', answers: 'player', members: [/^player/], prompt: 'Name a player who has been the PFA Players\' Player of the Year', topic: 'england', replaces: 'pfa-players-player' },
  { id: 'pfa-young-player', title: 'PFA Young Player of the Year', answers: 'player', members: [/^player/], prompt: 'Name a player who has been the PFA Young Player of the Year', topic: 'england' },
  { ...EUROPEAN_CUP, id: 'european-cup-winners', answers: 'club', members: [/^winners/], prompt: 'Name a club that has won the European Cup or Champions League', replaces: 'european-cup-winners' },
  { ...EUROPEAN_CUP, id: 'european-cup-finalists', answers: 'club', members: [/^winners/, /^runners/], prompt: 'Name a club that has played in a European Cup or Champions League final' },
  { ...EUROPEAN_CUP, id: 'european-cup-final-venues', answers: 'stadium', members: [/^venue/], prompt: 'Name a stadium that has hosted a European Cup or Champions League final' },
  { id: 'european-cup-winning-managers', title: 'List of European Cup and UEFA Champions League winning managers', answers: 'manager', members: [/winning manager/], prompt: 'Name a manager who has won the European Cup or Champions League', topic: 'managers', replaces: 'european-cup-winning-managers' },
  { ...EUROPA, id: 'uefa-cup-winners', members: [/^winners/], prompt: 'Name a club that has won the UEFA Cup or Europa League' },
  { ...EUROPA, id: 'uefa-cup-finalists', members: [/^winners/, /^runners/], prompt: 'Name a club that has played in a UEFA Cup or Europa League final' },
  { ...FA_CUP, id: 'fa-cup-winners', members: [/^winners/], prompt: 'Name a club that has won the FA Cup', replaces: 'fa-cup-winners' },
  { ...FA_CUP, id: 'fa-cup-finalists', members: [/^winners/, /^runners/], prompt: 'Name a club that has played in an FA Cup final' },
  { ...LEAGUE_CUP, id: 'league-cup-winners', members: [/^winners/], prompt: 'Name a club that has won the League Cup' },
  { ...LEAGUE_CUP, id: 'league-cup-finalists', members: [/^winners/, /^runners/], prompt: 'Name a club that has played in a League Cup final' },
  { id: 'english-champions', title: 'List of English football champions', answers: 'club', members: [/^champions/], prompt: 'Name a club that has been champions of England', topic: 'england' },
  { id: 'world-cup-final-venues', title: 'List of FIFA World Cup finals', answers: 'stadium', members: [/^venue/], happened: /^winners/, prompt: 'Name a stadium where a World Cup final has been played', topic: 'world-cups' },
  { id: 'world-cup-hosts', title: 'FIFA World Cup', answers: 'country', members: [/^hosts?\b/], happened: /champions/, prompt: 'Name a country that has hosted a World Cup', topic: 'world-cups' },
  { id: 'euro-hosts', title: 'UEFA European Championship', answers: 'country', members: [/^hosts?\b/], happened: /^final winners/, skip: /^europe$/i, prompt: 'Name a country that has hosted a European Championship, not counting the Europe-wide Euro 2020', topic: 'european-nights' },
]

export interface HonourMember {
  /** Article titles, or for a country the name the cell gives. */
  target: string
  year: number
}

export interface HonourRow {
  year: number
  /** Who one cell of one row names. A shared award names several; none at all means the cell was not understood. */
  members: HonourMember[]
  /** The cell as text, to say what was not understood. */
  said: string
}

const NOBODY = /\b(?:not (?:awarded|held|contested|played|presented)|no (?:award|winner|competition|final)|cancelled|abandoned|vacant|suspended|withheld|on aggregate)\b|^[-—–?]*$|^(?:n\/a|tbd|tba)$/i
const NOT_A_MEMBER = /^(?:File|Image|Category):|national .*team|^List of |^\d{4}\b/i

/** The year a row is about: of a season, the one it ends in. */
function yearOf(cell: string): number | undefined {
  const text = plain(cell)
  const season = /\b(1[89]\d{2}|20\d{2})\s*[–—/-]\s*\d{2}(?:\d{2})?\b/.exec(text)
  if (season)
    return Number(season[1]) + 1
  const year = /\b(1[89]\d{2}|20\d{2})\b/.exec(text)
  return year ? Number(year[1]) : undefined
}

function countriesIn(cell: string): string[] {
  const flagged = [...cell.matchAll(/\{\{\s*(?:flag|flagu|flagcountry)\s*\|\s*([^|{}]+)/gi)].map(m => m[1]!.trim())
  // A host is often linked to its national side: the words shown are the country.
  const linked = links(cell).filter(l => !/^List of |^\d{4}\b/.test(l.target)).map(l => l.label)
  const named = [...flagged, ...linked]
  if (named.length > 0)
    return [...new Set(named)]
  return stripped(cell.replace(/<br\s*\/?>/gi, ',')).split(/,| and |&/).map(p => p.trim()).filter(p => /^[A-Z]/.test(p))
}

function membersIn(cell: string, answers: HonourAnswers): string[] {
  if (answers === 'country')
    return countriesIn(cell)
  const found = links(cell).map(l => l.target).filter(t => !NOT_A_MEMBER.test(t))
  // An award can be shared, so every person in the cell; a club or ground cell names one, then says things about it.
  return answers === 'player' || answers === 'manager' ? found : found.slice(0, 1)
}

const column = (table: Table, wanted: RegExp) => table.columns.findIndex(c => wanted.test(c))

export function parseHonour(text: string, spec: HonourSpec): HonourRow[] {
  const needed = [...spec.members, ...spec.only ? [spec.only.column] : [], ...spec.happened ? [spec.happened] : []]
  const table = wikitables(text).find(t => t.rows.length >= 10 && needed.every(wanted => column(t, wanted) !== -1))
  if (!table)
    return []
  const dated = Math.max(0, column(table, /^(?:year|season|final\b|world cup)/))
  const out: HonourRow[] = []
  for (const row of table.rows) {
    // One cell across the whole table is a remark between rows.
    if (new Set(row).size === 1)
      continue
    const year = yearOf(row[dated]!)
    if (year === undefined)
      continue
    if (spec.only && !spec.only.is.test(plain(row[column(table, spec.only.column)]!)))
      continue
    if (spec.happened) {
      const done = row[column(table, spec.happened)]!.trim()
      if (!done || NOBODY.test(plain(done) || 'something'))
        continue
    }
    for (const wanted of spec.members) {
      const cell = row[column(table, wanted)]!
      const said = plain(cell) || membersIn(cell, spec.answers)[0] || ''
      if (spec.skip?.test(said))
        continue
      const members = membersIn(cell, spec.answers).map(target => ({ target, year }))
      if (members.length > 0 || (said && !NOBODY.test(said)))
        out.push({ year, members, said })
    }
  }
  return out
}
