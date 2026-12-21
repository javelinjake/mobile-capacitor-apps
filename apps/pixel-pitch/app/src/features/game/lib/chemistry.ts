import type { ChemistryRules, Fielded, LineupScore } from '@ld/pixel-pitch-core'
import { NATIONS, teamName } from '@ld/pixel-pitch-core'
import { formatPercent, formatSigned } from '@ld/utils/number/format-number'
import { art } from './art'

type Linked = Pick<Fielded, 'nation' | 'team'>

export const nationName = (nation: number) => NATIONS[nation] ?? 'No nation'

/** The nation's flag sprite, 14 × 10. */
export const flagOf = (nation: number) => (NATIONS[nation] ? art(`flags/flag_${NATIONS[nation].toLowerCase()}.png`) : null)

/** "A. Hesvik": the initial tells apart the squad's two Hesviks, where the surname alone does not. */
export function shortName(name: string) {
  const parts = name.split(' ')
  return parts.length > 1 ? `${parts[0].charAt(0)}. ${parts.at(-1)}` : name
}

export const surname = (name: string) => name.split(' ').at(-1) ?? name

/** What links a line-up: each nation or album team with two or more starters, the most first. */
export interface ChemistryLink {
  kind: 'nation' | 'team'
  label: string
  count: number
  nation?: number
}

export function chemistryLinks(players: ReadonlyArray<Linked | null>): ChemistryLink[] {
  const nations = new Map<number, number>()
  const teams = new Map<string, number>()
  for (const player of players) {
    if (!player)
      continue
    nations.set(player.nation, (nations.get(player.nation) ?? 0) + 1)
    if (player.team)
      teams.set(player.team, (teams.get(player.team) ?? 0) + 1)
  }
  const links: ChemistryLink[] = [
    ...[...nations].filter(([, count]) => count > 1).map(([nation, count]) => ({ kind: 'nation' as const, label: nationName(nation), count, nation })),
    ...[...teams].filter(([, count]) => count > 1).map(([team, count]) => ({ kind: 'team' as const, label: teamName(team), count })),
  ]
  return links.sort((a, b) => b.count - a.count || (a.kind === b.kind ? 0 : a.kind === 'nation' ? -1 : 1))
}

/** The chemistry rule in a sentence, from the live numbers. */
export function chemistryRule(rules: ChemistryRules) {
  const [, one = 0, more = one] = rules.nationPips
  return `Each starter earns up to ${rules.maxPips} pips: ${one} for another starter from their nation, ${more} for two or more, and +${rules.teamPips} for a team-mate from their album team. Every pip is ${formatPercent(rules.bonusPerPip, { decimals: 1, signed: true })} on the line-up score.`
}

/**
 * How a change of player moves the line-up score, split in two: what they add by playing (rating × fit) and what the
 * change of chemistry adds or takes. The two add up to the whole change. `bonus` is the album's, on both.
 */
export function splitChange(before: LineupScore, after: LineupScore, bonus: number) {
  const play = (after.average - before.average) * (1 + after.chemistry) * (1 + bonus)
  const chemistry = before.average * (after.chemistry - before.chemistry) * (1 + bonus)
  return { total: after.exact - before.exact, play, chemistry }
}

/**
 * Who a player would link with in a line-up, in words: "links with 2 from Northvale, team-mate of A. Hesvik". `others`
 * are the other starters with their names.
 */
export function linkWords(player: Linked, others: ReadonlyArray<{ fielded: Linked, name: string }>) {
  const nation = others.filter(other => other.fielded.nation === player.nation).length
  const mates = player.team ? others.filter(other => other.fielded.team === player.team).map(other => shortName(other.name)) : []
  const words = [
    nation > 0 ? `${nation} from ${nationName(player.nation)}` : null,
    mates.length > 0 ? `team-mate of ${mates.join(' and ')}` : null,
  ].filter(Boolean).join(', ')
  return words ? `links with ${words}` : 'links with no one'
}

/** A signed score change to one decimal: "+1.2", "−0.8", "±0". */
export function signed(value: number) {
  if (Math.abs(value) < 0.05)
    return '±0'
  return formatSigned(value, { decimals: 1 })
}
