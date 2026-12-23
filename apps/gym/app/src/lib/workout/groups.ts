/**
 * Supersets: neighbouring moves that share a `group`, done one after the other with the rest after the round. The same
 * rules serve a workout, a saved workout and a programme day. A group is only ever a run of neighbours, two or more;
 * `tidyGroups` restores that after any edit, so no other rule has to defend itself against half a pair.
 */
interface Grouped { group?: string | null }

export const MAX_GROUP = 4

/** The list as blocks: a superset is one block, a move on its own is another. */
export function blocks<T extends Grouped>(items: T[]): T[][] {
  const out: T[][] = []
  for (const item of items) {
    const last = out.at(-1)
    if (item.group && last?.[0]!.group === item.group)
      last.push(item)
    else
      out.push([item])
  }
  return out
}

export function blockOf<T extends Grouped>(items: T[], item: T): T[] {
  return blocks(items).find(b => b.includes(item)) ?? [item]
}

/** A lone member is no longer paired, and two runs that ended up with one name become two groups. */
export function tidyGroups<T extends Grouped>(items: T[]): T[] {
  const seen = new Set<string>()
  let changed = false
  const next = blocks(items).flatMap((block) => {
    const group = block[0]!.group ?? null
    if (!group)
      return block
    let name: string | null = block.length > 1 ? group : null
    while (name && seen.has(name))
      name = `${name}+`
    if (name)
      seen.add(name)
    if (name === group)
      return block
    changed = true
    return block.map(item => ({ ...item, group: name }))
  })
  return changed ? next : items
}

/** Up or down one place. Inside a superset the members swap; at its edge the whole superset moves, and nothing lands in the middle of one. */
export function moveInBlocks<T extends Grouped>(items: T[], index: number, delta: number): T[] {
  const item = items[index]
  if (!item || !delta)
    return items
  const list = blocks(items)
  const at = list.findIndex(b => b.includes(item))
  const block = list[at]!
  const inside = block.indexOf(item)
  const step = Math.sign(delta)
  if (block[inside + step]) {
    const swapped = [...block]
    swapped[inside] = block[inside + step]!
    swapped[inside + step] = item
    return list.map(b => b === block ? swapped : b).flat()
  }
  if (!list[at + step])
    return items
  const next = [...list]
  next[at] = list[at + step]!
  next[at + step] = block
  return next.flat()
}

/** What the move after this one's superset is, if the two could be joined. */
export function canJoin<T extends Grouped>(items: T[], item: T): T | null {
  const list = blocks(items)
  const at = list.findIndex(b => b.includes(item))
  const block = list[at]
  const next = list[at + 1]
  return block && next && block.at(-1) === item && block.length + next.length <= MAX_GROUP ? next[0]! : null
}

/** Pair a move with the one after it, taking in whatever superset either is already in. */
export function joinNext<T extends Grouped>(items: T[], item: T, name: string): T[] {
  const other = canJoin(items, item)
  if (!other)
    return items
  const joined = new Set([...blockOf(items, item), ...blockOf(items, other)])
  const group = item.group ?? other.group ?? name
  return items.map(i => joined.has(i) ? { ...i, group } : i)
}

/** Break a superset after this move. Either side left on its own stops being one. */
export function splitAfter<T extends Grouped>(items: T[], item: T, name: string): T[] {
  const block = blockOf(items, item)
  const rest = new Set(block.slice(block.indexOf(item) + 1))
  return rest.size ? tidyGroups(items.map(i => rest.has(i) ? { ...i, group: name } : i)) : items
}

/** "Superset 1 of 2", or null for a move on its own. */
export function groupLabel<T extends Grouped>(items: T[], item: T): string | null {
  const block = blockOf(items, item)
  return block.length > 1 ? `Superset ${block.indexOf(item) + 1} of ${block.length}` : null
}
