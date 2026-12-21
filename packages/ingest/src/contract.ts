import type { Scope, SourceAdapter } from './types'

/**
 * The rules every adapter keeps, as a list of what it breaks (empty when it keeps them all). Run it in the adapter's
 * tests against recorded responses.
 */
export async function adapterProblems(adapter: SourceAdapter, scope: Scope): Promise<string[]> {
  const problems: string[] = []
  const check = (ok: boolean, problem: string) => {
    if (!ok)
      problems.push(problem)
  }
  check(/^[a-z][a-zA-Z0-9]*$/.test(adapter.id), 'the id must be a plain camelCase word')
  check(adapter.provides.length > 0, 'it provides nothing')
  check(typeof adapter.isConfigured({}) === 'boolean', 'isConfigured must answer with an empty environment')
  check(!adapter.provides.includes('fame') || !!adapter.loadFame, 'it says it provides fame but has no loadFame')
  check(!adapter.provides.includes('verify') || !!adapter.verify, 'it says it provides verify but has no verify')
  const loads = adapter.provides.includes('entities') || adapter.provides.includes('facts')
  check(!loads || !!adapter.load, 'it says it provides entities or facts but has no load')
  if (!adapter.load)
    return problems

  const pages = []
  for await (const page of adapter.load(scope))
    pages.push(page)
  check(pages.length > 0, 'load yields no page for the scope')
  const entities = pages.flatMap(p => p.entities)
  const facts = pages.flatMap(p => p.facts)
  for (const e of entities)
    check(e.source === adapter.id && !!e.externalId && !!e.kind && !!e.name.trim() && (!e.birthDate || /^\d{4}-\d{2}-\d{2}$/.test(e.birthDate)), `bad entity ${JSON.stringify(e)}`)
  const known = new Set(entities.map(e => e.externalId))
  for (const f of facts) {
    check(f.source === adapter.id && !!f.relation, `bad fact ${JSON.stringify(f)}`)
    check(known.has(f.subject.externalId) && known.has(f.object.externalId), `fact about an entity it never described: ${f.subject.externalId} ${f.relation} ${f.object.externalId}`)
  }
  for (const [i, page] of pages.entries()) {
    const cursor = JSON.parse(JSON.stringify(page.cursor)) as Record<string, unknown>
    let rest = 0
    for await (const _ of adapter.load(scope, cursor))
      rest += 1
    check(rest === pages.length - i - 1, `resuming after page ${i + 1} yields ${rest} pages, not ${pages.length - i - 1}`)
  }
  return problems
}
