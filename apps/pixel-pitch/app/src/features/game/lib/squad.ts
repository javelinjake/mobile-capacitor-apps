import type { GameConfig, Position, Rarity } from '@ld/pixel-pitch-core'
import type { SquadCard } from './club'
import { canUpgrade, copiesToUpgrade, RARITIES, trainingCost } from '@ld/pixel-pitch-core'

export type SquadSort = 'rating' | 'position' | 'rarity' | 'team' | 'newest' | 'merge' | 'copies' | 'skill'
/** What a link into the Players list asks to show first (`?view=train`, `?view=merge`). */
export type SquadFilter = 'all' | Position | 'train' | 'merge'

/** Which players the Players list shows: every part narrows it, and an empty part lets everyone through. */
export interface SquadFilters {
  positions: Position[]
  rarities: Rarity[]
  nation: number | null
  /** Only those who can be trained or merged now, or only the locked ones. */
  show: 'all' | 'train' | 'merge' | 'locked' | 'skilled' | 'cup'
  /** Part of a name, any case. */
  search: string
}

export const NO_FILTERS: SquadFilters = { positions: [], rarities: [], nation: null, show: 'all', search: '' }

/** The filters a link asks for: a position, or the players who can train or merge now. */
export function filtersFor(filter: SquadFilter): SquadFilters {
  if (filter === 'all')
    return NO_FILTERS
  if (filter === 'train' || filter === 'merge')
    return { ...NO_FILTERS, show: filter }
  return { ...NO_FILTERS, positions: [filter] }
}

export const SHOWS: Array<{ value: SquadFilters['show'], label: string }> = [
  { value: 'all', label: 'Everyone' },
  { value: 'train', label: 'Can train' },
  { value: 'merge', label: 'Can merge' },
  { value: 'locked', label: 'Locked' },
  { value: 'skilled', label: 'Has a skill' },
  { value: 'cup', label: 'In a cup line-up' },
]

export const SORTS: Array<{ value: SquadSort, label: string }> = [
  { value: 'rating', label: 'Rating' },
  { value: 'position', label: 'Position' },
  { value: 'rarity', label: 'Rarity' },
  { value: 'team', label: 'Nation & team' },
  { value: 'newest', label: 'Newest' },
  { value: 'merge', label: 'Nearest merge' },
  { value: 'copies', label: 'Most copies' },
  { value: 'skill', label: 'Skill level' },
]

const RARITY_NAME: Record<Rarity, string> = { grassroots: 'Grassroots', semipro: 'Semi-Pro', pro: 'Pro', star: 'Star', legend: 'Legend' }

const POSITION_ORDER: Record<Position, number> = { GK: 0, DEF: 1, MID: 2, FWD: 3 }
const RARITY_ORDER = new Map<Rarity, number>(RARITIES.map((rarity, index) => [rarity, index]))

/** How close a card is to its next star: copies banked, copies needed, and whether it can merge now or is at the top. */
export function mergeProgress(entry: SquadCard, config: GameConfig) {
  const top = entry.card.stars >= config.cards.maxStars
  const need = top ? 0 : copiesToUpgrade(entry.card.stars, config)
  const ready = canUpgrade(entry.card, config)
  // Copies still to find for the next star: 0 when ready or at the top.
  const short = top || ready ? 0 : Math.max(0, need - entry.card.copies)
  return { have: entry.card.copies, need, ready, top, short }
}

/**
 * What a sale would throw away: the players ready to merge (a free star, lost with them) and those one copy short.
 * Both sell screens ask about these first.
 */
export function sellWarnings(picked: readonly SquadCard[], config: GameConfig) {
  const ready = picked.filter(entry => mergeProgress(entry, config).ready)
  const nearly = picked.filter(entry => entry.card.copies > 0 && mergeProgress(entry, config).short === 1)
  return { ready, nearly }
}

/** The sale's words: who is in it, what is lost with them, and that the album keeps them. */
export function sellSummary(picked: readonly SquadCard[], total: number, config: GameConfig) {
  const names = `${picked.slice(0, 4).map(entry => entry.player.name).join(', ')}${picked.length > 4 ? ` and ${picked.length - 4} more` : ''}.`
  const { ready, nearly } = sellWarnings(picked, config)
  const list = (entries: readonly SquadCard[]) => entries.slice(0, 3).map(entry => entry.player.name).join(', ') + (entries.length > 3 ? ` and ${entries.length - 3} more` : '')
  return [
    names,
    ready.length > 0 ? `${list(ready)} ${ready.length === 1 ? 'is' : 'are'} ready to merge: selling loses that star.` : null,
    nearly.length > 0 ? `${list(nearly)} ${nearly.length === 1 ? 'is' : 'are'} one copy from the next star.` : null,
    `You get ${total.toLocaleString('en-GB')} coins. They leave your squad for good, but stay collected in your album.`,
  ].filter((line): line is string => line !== null).join(' ')
}

export function canTrainNow(entry: SquadCard, coins: number, config: GameConfig) {
  const cost = trainingCost(entry.card, entry.player, config)
  return 'cost' in cost && coins >= cost.cost
}

/**
 * The squad in the order asked for, and only that: new signings take their place like anyone else (their NEW badge
 * marks them; the Newest order puts them first). `order` is each card's place in the squad as stored (later is newer).
 */
export function sortSquad(list: readonly SquadCard[], sort: SquadSort, order: ReadonlyMap<string, number>, config: GameConfig): SquadCard[] {
  const newest = (a: SquadCard, b: SquadCard) => (order.get(b.card.id) ?? 0) - (order.get(a.card.id) ?? 0)
  const nearest = (entry: SquadCard) => {
    const progress = mergeProgress(entry, config)
    return progress.top ? Number.POSITIVE_INFINITY : progress.need - progress.have
  }
  return [...list].sort((a, b) => {
    if (sort === 'rating')
      return b.fielded.rating - a.fielded.rating || newest(a, b)
    if (sort === 'position')
      return POSITION_ORDER[a.player.position] - POSITION_ORDER[b.player.position] || b.fielded.rating - a.fielded.rating
    if (sort === 'rarity')
      return (RARITY_ORDER.get(b.player.rarity) ?? 0) - (RARITY_ORDER.get(a.player.rarity) ?? 0) || b.fielded.rating - a.fielded.rating
    if (sort === 'team')
      return a.player.nation - b.player.nation || (a.player.team ?? '~').localeCompare(b.player.team ?? '~') || b.fielded.rating - a.fielded.rating
    if (sort === 'merge')
      return nearest(a) - nearest(b) || b.card.copies - a.card.copies || b.fielded.rating - a.fielded.rating
    if (sort === 'skill')
      return (b.fielded.skill?.level ?? 0) - (a.fielded.skill?.level ?? 0) || b.card.stars - a.card.stars || b.fielded.rating - a.fielded.rating
    if (sort === 'copies')
      return b.card.copies - a.card.copies || b.fielded.rating - a.fielded.rating
    return newest(a, b)
  })
}

/** The squad the filters let through. A position takes in players who can also play there. */
export function filterSquad(list: readonly SquadCard[], filters: SquadFilters, coins: number, config: GameConfig, locked: readonly string[] = [], cup: ReadonlyArray<string | null> = []): SquadCard[] {
  const search = filters.search.trim().toLowerCase()
  return list.filter((entry) => {
    if (filters.nation !== null && entry.player.nation !== filters.nation)
      return false
    if (filters.positions.length > 0 && !filters.positions.some(position => entry.player.position === position || entry.player.altPosition === position))
      return false
    if (filters.rarities.length > 0 && !filters.rarities.includes(entry.player.rarity))
      return false
    if (search && !entry.player.name.toLowerCase().includes(search))
      return false
    if (filters.show === 'merge')
      return mergeProgress(entry, config).ready
    if (filters.show === 'train')
      return canTrainNow(entry, coins, config)
    if (filters.show === 'locked')
      return locked.includes(entry.card.id)
    if (filters.show === 'skilled')
      return entry.fielded.skill !== undefined
    if (filters.show === 'cup')
      return cup.includes(entry.card.id)
    return true
  })
}

/** Each filter that is on, in a few words, with what turns it off: for the line above the list. */
export function activeFilters(filters: SquadFilters, nationName: (nation: number) => string): Array<{ key: string, label: string, clear: Partial<SquadFilters> }> {
  return [
    ...filters.positions.map(position => ({ key: `p-${position}`, label: position, clear: { positions: filters.positions.filter(entry => entry !== position) } })),
    ...filters.rarities.map(rarity => ({ key: `r-${rarity}`, label: RARITY_NAME[rarity], clear: { rarities: filters.rarities.filter(entry => entry !== rarity) } })),
    ...(filters.nation !== null ? [{ key: 'nation', label: nationName(filters.nation), clear: { nation: null } }] : []),
    ...(filters.show !== 'all' ? [{ key: 'show', label: SHOWS.find(entry => entry.value === filters.show)!.label, clear: { show: 'all' as const } }] : []),
    ...(filters.search.trim() ? [{ key: 'search', label: `"${filters.search.trim()}"`, clear: { search: '' } }] : []),
  ]
}

/**
 * The quick pick for bulk selling: bench players rated under `below`. Starters and locked players are never picked,
 * and nor is anyone with spare copies banked (they are on their way to a star); `kept` counts those left out for
 * having copies.
 */
export function pickUnder(list: readonly SquadCard[], below: number, lineup: ReadonlyArray<string | null>, locked: readonly string[] = []): { ids: string[], kept: number } {
  const bench = list.filter(entry => !lineup.includes(entry.card.id) && !locked.includes(entry.card.id) && entry.fielded.rating < below)
  return { ids: bench.filter(entry => entry.card.copies === 0).map(entry => entry.card.id), kept: bench.filter(entry => entry.card.copies > 0).length }
}

/** A sale worth a second look: a Star or Legend, a card with stars or copies on it. */
export function needsConfirm(entry: SquadCard) {
  return entry.player.rarity === 'star' || entry.player.rarity === 'legend' || entry.card.stars > 1 || entry.card.copies > 0
}

/** The colour of a rating badge on the pitch: how well the player suits the slot. */
export function fitTone(fit: number) {
  return fit < 0.75 ? 'bg-error text-error-content' : fit < 1 ? 'bg-warning text-warning-content' : 'bg-success text-success-content'
}

/** The line-up with `cardId` put in `slot`: if they were playing elsewhere, the two swap. */
export function placeIn(lineup: ReadonlyArray<string | null>, slot: number, cardId: string | null) {
  const next = [...lineup]
  const from = cardId ? next.indexOf(cardId) : -1
  if (from >= 0)
    next[from] = next[slot]
  next[slot] = cardId
  return next
}
