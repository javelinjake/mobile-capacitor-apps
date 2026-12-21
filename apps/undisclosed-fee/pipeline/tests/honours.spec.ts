import type { WikipediaClient } from '@ld/ingest/wikipedia'
import type { PagesScope } from '../src/packs/football/sources/wikipedia/pages'
import { wikitables } from '@ld/ingest/wikipedia'
import { describe, expect, it } from 'vitest'
import { HONOURS, parseHonour } from '../src/packs/football/sources/wikipedia/honours'
import { loadPages } from '../src/packs/football/sources/wikipedia/pages'
import { honourTemplates } from '../src/packs/football/templates/honours'
import { indexFacts } from '../src/templates/facts'

const spec = (id: string) => HONOURS.find(h => h.id === id)!

/** A table with enough rows to count: the ones given, then ordinary years. */
function table(head: string[], rows: string[][], filler: (year: number) => string[]) {
  const all = [...rows, ...Array.from({ length: 10 }, (_, i) => filler(1990 + i))]
  return `{| class="wikitable"\n!${head.join('!!')}\n${all.map(r => `|-\n|${r.join('\n|')}`).join('\n')}\n|}`
}

const BALLON = table(['Year', 'Rank', 'Player'], [
  ['[[1956 Ballon d\'Or|1956]]', '1st', '{{flagicon|ENG}} [[Stanley Matthews]]{{refn|See [[Blackpool F.C.]]}}'],
  ['1956', '2nd', '{{nowrap|{{flagicon|ESP}} [[Alfredo Di Stéfano]]}}'],
  ['2020', 'colspan="1"|1st', 'Not awarded'],
], year => [String(year), '4th', '[[Somebody Else]]'])

const HOSTS = table(['Ed.', 'Year', 'Hosts', 'Final champions'], [
  ['1', '[[1954 FIFA World Cup|1954]]', '{{flag|Switzerland}}', '{{fb-big|FRG}}'],
  ['2', '2002', '{{flag|South Korea}}<br />{{flag|Japan}}', '{{fb-big|BRA}}'],
  ['3', '2030', '{{flag|Morocco}}', ''],
  ['4', '1974', '{{flagicon|FRG}} [[West Germany national football team|West Germany]]', '{{fb-big|FRG}}'],
], year => [String(year), String(year), '{{flag|Japan}}', '{{fb-big|BRA}}'])

describe('honour pages', () => {
  it('ties whoever held an honour in more years more strongly to it', () => {
    const fact = (id: number, subject: string, year: number) => ({ id, subject, relation: 'honoured', object: 'h', start: year, end: year, qualifiers: {} })
    const facts = indexFacts([], [fact(1, 'once', 2000), fact(2, 'twice', 2001), fact(3, 'twice', 2002), fact(4, 'often', 2003), fact(5, 'often', 2004), fact(6, 'often', 2005)])
    const answers = honourTemplates[0]!.answers(facts, { honour: 'h' })
    expect(answers.map(a => [a.entityId, a.relevance])).toEqual([['once', 3], ['twice', 4], ['often', 5]])
  })

  it('takes the winners from a ranked table, and passes over a year without one', () => {
    const rows = parseHonour(BALLON, spec('ballon-dor-winners'))
    expect(rows.flatMap(r => r.members.map(m => `${r.year} ${m.target}`))).toEqual(['1956 Stanley Matthews'])
    expect(parseHonour(BALLON, spec('ballon-dor-podium')).flatMap(r => r.members.map(m => m.target))).toEqual(['Stanley Matthews', 'Alfredo Di Stéfano'])
  })

  it('reads hosts by name, leaving out a tournament not yet played', () => {
    const named = new Set(parseHonour(HOSTS, spec('world-cup-hosts')).flatMap(r => r.members.map(m => m.target)))
    expect([...named]).toEqual(['Switzerland', 'South Korea', 'Japan', 'West Germany'])
  })

  it('passes over a tournament played all over the continent', () => {
    const euro = table(['Year', 'Hosts', 'Final winners'], [['2020', '{{flag|Europe}}', '{{fb-big|ITA}}']], year => [String(year), '{{flag|Italy}}', '{{fb-big|ITA}}'])
    expect(parseHonour(euro, spec('euro-hosts')).some(r => r.year === 2020)).toBe(false)
  })

  it('keeps a row apart from the next when a sort template was never closed', () => {
    const [read] = wikitables(`{| class="wikitable"\n!Year!!Nat.!!Player\n|-\n| 2016 || {{sort|{{flagicon|ALG}}|| {{sortname|Riyad|Mahrez}}\n|}`)
    expect(read!.rows[0]![2]).toBe('[[Riyad Mahrez|Riyad Mahrez]]')
  })

  it('claims who was honoured, and says when a row names nobody it can find', async () => {
    const page = (text: string) => ({ title: 'Ballon d\'Or', qid: 'Q1', revision: 7, text })
    const client: WikipediaClient = {
      pages: async titles => new Map(titles.map(t => [t, page(BALLON)])),
      leads: async () => new Map(),
      items: async () => new Map(),
      resolve: async titles => new Map(titles.filter(t => t !== 'Alfredo Di Stéfano').map(t => [t, { qid: `Q-${t}`, title: t }])),
    }
    const scope: PagesScope = { units: [{ read: 'honour', honour: 'ballon-dor-podium', title: 'Ballon d\'Or' }], countries: [], grounds: [] }
    const said: string[] = []
    for await (const read of loadPages({ client, humans: async ids => new Set(ids), log: line => said.push(line) }, scope)) {
      expect(read.facts!.map(f => [f.subject.externalId, f.relation, f.object?.externalId, f.startYear])).toEqual([['Q-Stanley Matthews', 'honoured', 'honour:ballon-dor-podium', 1956]])
      expect(read.entities!.find(e => e.kind === 'honour')!.meta!.missing).toEqual(['1956 Alfredo Di Stéfano'])
    }
    expect(said[0]).toContain('ballon-dor-podium is incomplete')
  })
})
