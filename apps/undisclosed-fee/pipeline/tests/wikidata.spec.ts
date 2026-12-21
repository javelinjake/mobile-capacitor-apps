import { describe, expect, it } from 'vitest'
import { wikidataAdapter } from '../src/packs/football/sources/wikidata/adapter'
import { FEMALE, outsiders } from '../src/packs/football/sources/wikidata/queries'
import { exclusions } from '../src/packs/football/steps/exclusions'
import { run } from '../src/steps/run'
import { LIST, PLAYERS, SCOPE, worldClient, worldContext } from './world'

async function spellsOf(players = PLAYERS) {
  const facts = []
  for await (const page of wikidataAdapter({ client: worldClient(players) }).load!(SCOPE))
    facts.push(...page.facts)
  return facts.filter(f => f.relation.startsWith('played_for'))
}

describe('the wikidata adapter', () => {
  it('gives no playing spell to someone whose occupations have no football in them', async () => {
    const singer = { ...PLAYERS[0]!, id: 'Q5000', name: 'A Singer', outsider: true }
    const spells = await spellsOf([...PLAYERS, singer])
    expect(spells.some(f => f.subject.externalId === PLAYERS[0]!.id)).toBe(true)
    expect(spells.filter(f => f.subject.externalId === singer.id)).toEqual([])
  })

  it('gives no spell at the men\'s clubs and teams to a woman', async () => {
    const woman = { ...PLAYERS[1]!, id: 'Q5001', name: 'A Woman', woman: true }
    const spells = await spellsOf([...PLAYERS, woman])
    expect(spells.filter(f => f.subject.externalId === woman.id)).toEqual([])
    expect(outsiders(['Q1'])).toContain(`wdt:P21 wd:${FEMALE}`)
  })
})

describe('applying the rules to people already loaded', () => {
  it('removes the playing spells of people the rules now leave out, and their facts', async () => {
    const ctx = await worldContext()
    try {
      await run(ctx, { scope: SCOPE, lists: [LIST] })
      const target = PLAYERS[3]!
      const count = async (table: string, column: string) => Number((await ctx.db.query<{ n: string }>(`select count(*) as n from pipeline.${table}
        where relation like 'played%' and ${column}`, [target.id]))[0]!.n)
      const facts = `subject_id = (select entity_id from pipeline.entity_external_ids where source = 'wikidata' and external_id = $1)`
      expect(await count('source_facts', 'subject_external_id = $1')).toBeGreaterThan(0)
      expect(await count('facts', facts)).toBeGreaterThan(0)

      const done = await exclusions(ctx, worldClient(PLAYERS.map(p => (p === target ? { ...p, woman: true } : p))), { batch: 5 })
      expect(done.people.map(p => p.id)).toEqual([target.id])
      expect(done.removed).toBeGreaterThan(0)
      expect(await count('source_facts', 'subject_external_id = $1')).toBe(0)
      expect(await count('facts', facts)).toBe(0)
    }
    finally {
      await ctx.db.close()
    }
  })
})
