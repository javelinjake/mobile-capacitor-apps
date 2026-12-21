import type { Spell } from './infobox'
import { matchKey } from '@ld/ingest'
import { notSenior } from './infobox'

// Which held country a link to a national side means.

export interface Named { id: string, name: string, aliases?: string[] }

const NATIONAL_SIDE = /^(.+?) (?:men's )?national (?:association football|football|soccer) team$/i

/** The senior side of a country the scope knows, and only when the row calls it by that country's name. */
export function countryResolver(countries: Named[]): (spell: Pick<Spell, 'target' | 'label'>) => string | undefined {
  const names = new Map<string, Set<string>>()
  for (const country of countries) {
    for (const name of [country.name, ...country.aliases ?? []])
      names.set(matchKey(name), (names.get(matchKey(name)) ?? new Set()).add(country.id))
  }
  return (spell) => {
    const named = NATIONAL_SIDE.exec(spell.target)
    const ids = named ? names.get(matchKey(named[1]!)) : undefined
    if (!ids || ids.size !== 1 || notSenior(spell.target))
      return undefined
    const [id] = [...ids]
    return names.get(matchKey(spell.label))?.has(id!) ? id : undefined
  }
}
