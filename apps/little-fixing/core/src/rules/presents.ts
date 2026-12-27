import type { Save, Village, Who, Wish } from './types'
import { addFinish, readCopy } from './finishes'

/**
 * Presents. Everybody has one thing they would love, and lets it slip if you stop and talk. You print it, take it to them
 * under your arm, and it is theirs for good. A wrong guess costs nothing: it is liked, and handed back, and it is still under
 * your arm for the next person. Nobody keeps a score, and nobody likes you any less.
 */

export const wishOf = ({ presents }: Village, who: Who): Wish | null => presents.wants[who] ?? null
/** Everybody who would love something, in the order of the drawings. */
export const wishers = ({ presents }: Village): Who[] => Object.keys(presents.wants) as Who[]
export const hasHadTheirs = (save: Pick<Save, 'presents'>, who: Who): boolean => save.presents[who] !== undefined
export const presentsGiven = (save: Pick<Save, 'presents'>): number => Object.keys(save.presents).length

/** Whether it is the very thing, the very thing in the wrong colours, or something they would never have thought of. */
export type Suits = 'love' | 'wrong-look' | 'not-theirs'

export function howItSuits(village: Village, who: Who, key: string): Suits {
  const wish = wishOf(village, who)
  const { item, finish } = readCopy(key)
  if (item !== wish?.design)
    return 'not-theirs'
  return wish.in === undefined || wish.in === finish ? 'love' : 'wrong-look'
}

/** What to remember about something handed back: the thing itself, or only what it was in. */
const refused = (village: Village, who: Who, key: string): string => howItSuits(village, who, key) === 'wrong-look' ? key : readCopy(key).item

/** They have had this one from you, and gave it back. */
export function hasHandedBack(village: Village, save: Save, who: Who, key: string): boolean {
  return (save.giving.tried[who] ?? []).includes(refused(village, who, key))
}

/** What A would give them: whatever is under your arm, unless they have had their present or have handed that one back already. */
export function toGive(village: Village, save: Save, who: Who): string | null {
  const { underArm } = save.giving
  return underArm !== null && wishOf(village, who) && !hasHadTheirs(save, who) && !hasHandedBack(village, save, who, underArm) ? underArm : null
}

function withStock(save: Save, key: string, more: number): Save {
  return {
    ...save,
    stock: Object.fromEntries(Object.entries({ ...save.stock, [key]: (save.stock[key] ?? 0) + more }).filter(([, count]) => count > 0)),
  }
}

/** Back in the box, for another day. */
export function putPresentBack(save: Save): Save {
  const { underArm } = save.giving
  return underArm === null ? save : withStock({ ...save, giving: { ...save.giving, underArm: null } }, underArm, 1)
}

/** Out of the box and under your arm, in the way of nothing else you are carrying. One at a time: any other goes back. */
export function takeAsPresent(village: Village, save: Save, key: string): Save {
  if (!save.stock[key] || !village.designs.some(({ id }) => id === readCopy(key).item))
    return save
  const after = withStock(putPresentBack(save), key, -1)
  return { ...after, giving: { ...after.giving, underArm: key } }
}

/** You heard them say it, so it is in the notebook. */
export function hearWish(village: Village, save: Save, who: Who): Save {
  return !wishOf(village, who) || save.giving.heard.includes(who) ? save : { ...save, giving: { ...save.giving, heard: [...save.giving.heard, who] } }
}

/** Something to give, so it is worth listening for who would like it. */
export function isWorthAsking(village: Village, save: Save, who: Who): boolean {
  return save.designs.length > 0 && wishOf(village, who) !== null && !hasHadTheirs(save, who) && !save.giving.heard.includes(who)
}

/** Holds it out. The right thing is theirs, and anything else is still under your arm. */
export function givePresent(village: Village, save: Save, who: Who): Save {
  const key = toGive(village, save, who)
  if (key === null)
    return save
  const { giving } = save
  if (howItSuits(village, who, key) !== 'love')
    return { ...save, giving: { ...giving, tried: { ...giving.tried, [who]: [...giving.tried[who] ?? [], refused(village, who, key)] } } }
  return thankYou(village, { ...save, giving: { ...giving, underArm: null }, presents: { ...save.presents, [who]: save.day } })
}

/** What so many presents have brought you, once each. The first is on your shelf straight away. */
function thankYou(village: Village, save: Save): Save {
  const due = village.presents.thanks.filter(({ given, reward }) => presentsGiven(save) >= given && !save.rewards.includes(reward))
  if (due.length === 0)
    return save
  const after = { ...save, rewards: [...save.rewards, ...due.map(({ reward }) => reward)] }
  return due.some(({ reward }) => reward === 'every-finish') ? village.finishes.reduce((now, { id }) => addFinish(village, now, id), after) : after
}

/** One more person stops at the stall, once there is bunting on it. */
export const moreAtTheStall = (village: Village, save: Pick<Save, 'rewards'>): number => save.rewards.includes('bunting') ? village.presents.buntingBrings : 0
