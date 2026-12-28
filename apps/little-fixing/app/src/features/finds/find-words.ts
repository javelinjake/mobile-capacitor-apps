import type { Find, Save } from '@ld/little-fixing-core'
import { findKinds, finds, findWords } from '@ld/little-fixing-core'

/** The four rows of the tray, as they are in the plan: lost toys, from boats, from the village and from further out. */
export const ROWS = (Object.keys(findKinds) as Find['from'][]).map(from => ({ from, title: findKinds[from].title, finds: finds.filter(find => find.from === from) }))

export const countFound = ({ finds: got }: Pick<Save, 'finds'>) => finds.filter(({ id }) => got[id]).length

/** How many of it you have, once there is more than one. */
export const howMany = ({ finds: got }: Pick<Save, 'finds'>, { id }: Find) => (got[id] ?? 0) > 1 ? `You have ${got[id]}.` : null

/** The page when nobody has touched it: what it is for, and that there is no hurry. */
export function trayWords(save: Pick<Save, 'finds'>): string {
  const found = countFound(save)
  if (found === 0)
    return 'A tray with twenty-four spaces in it. The tide brings one now and then, and it doesn’t say when.'
  if (found === finds.length)
    return 'All twenty-four. The tide’s got nothing left to show you. It’ll keep coming in, though.'
  return 'Things the tide brought that aren’t for melting. Tap one to have a look at it.'
}

/** What a screen reader calls a space: the thing in it, or that there is one to come. */
export const spaceName = (save: Pick<Save, 'finds'>, { id }: Find) => save.finds[id] ? findWords[id]!.name : 'Not found yet'

export const storyOf = (save: Pick<Save, 'finds'>, { id, from }: Find) => save.finds[id] ? findWords[id]!.line : findKinds[from].notYet
