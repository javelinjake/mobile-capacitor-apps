import type { Relative } from './family'
import { FAMILY } from '../numbers'

/** A row of the tree. `hidden` is how many more there are than fit, behind a "+3". */
export interface TreeRow { shown: Relative[], hidden: number, /** The one in this row that the row below came from. */ via: string | null }

/** The family around one jar: whoever they were split from and the one before that, everyone from the same jar, and their own. */
export interface TreeView {
  focus: Relative
  /** The one it all goes back to, if he isn't already in a row, and how many splits there are between. */
  founder: { relative: Relative, between: number } | null
  rows: TreeRow[]
}

export interface FamilyIndex { byId: ReadonlyMap<string, Relative>, children: ReadonlyMap<string, readonly Relative[]> }

/** Oldest first, and by id when two are the same age, so the tree never shuffles. */
const inOrder = (a: Relative, b: Relative) => a.born - b.born || a.id.localeCompare(b.id)

export function indexFamily(relatives: readonly Relative[]): FamilyIndex {
  const children = new Map<string, Relative[]>()
  for (const relative of [...relatives].sort(inOrder)) {
    if (relative.parent !== null)
      children.set(relative.parent, [...children.get(relative.parent) ?? [], relative])
  }
  return { byId: new Map(relatives.map(relative => [relative.id, relative])), children }
}

/** Up to three of them, always with the one that matters, kept in order. */
function rowOf(relatives: readonly Relative[], keep: string | null): TreeRow {
  const first = relatives.slice(0, FAMILY.acrossTheTree)
  const kept = relatives.find(({ id }) => id === keep)
  const shown = kept && !first.includes(kept) ? [...first.slice(0, -1), kept] : first
  return { shown, hidden: relatives.length - shown.length, via: keep }
}

/**
 * The tree opens on yours, with where it came from above and its own pieces below. Pressing another jar opens it on that
 * one. A big family is never drawn all at once: it wouldn't fit, and it wouldn't be any use.
 */
export function treeAround({ byId, children }: FamilyIndex, focusId: string): TreeView | null {
  const focus = byId.get(focusId)
  if (!focus)
    return null
  const siblingsOf = (relative: Relative) => relative.parent === null ? [relative] : children.get(relative.parent) ?? [relative]
  const parentOf = (relative: Relative | undefined) => relative?.parent ? byId.get(relative.parent) : undefined

  const parent = parentOf(focus)
  const grandparent = parentOf(parent)
  const rows: TreeRow[] = [
    ...grandparent ? [rowOf([grandparent], grandparent.id)] : [],
    ...parent ? [rowOf(siblingsOf(parent), parent.id)] : [],
    rowOf(siblingsOf(focus), focus.id),
    rowOf(children.get(focus.id) ?? [], null),
  ]

  let top = grandparent ?? parent ?? focus
  const highest = top
  while (parentOf(top))
    top = parentOf(top)!
  return { focus, rows, founder: top === highest ? null : { relative: top, between: highest.generation - top.generation } }
}

/** Everyone in the row a jar is in, for the list behind "+3": the pieces of the one above, in order. */
export const piecesOf = ({ children }: FamilyIndex, id: string): readonly Relative[] => children.get(id) ?? []
