import type { Room, Thing } from '../places/types'
import type { Save, Village, Who } from '../rules/types'
import type { Outcome } from './outcome'
import { rooms } from '../places/rooms'
import { copyKey, readCopy } from '../rules/finishes'
import { findItem } from '../rules/items'
import { givePresent, hasHadTheirs, hearWish, howItSuits, isWorthAsking, putPresentBack, takeAsPresent, toGive, wishers, wishOf } from '../rules/presents'
import { notTheirs, presentsBring, presentWords, WRONG_LOOK } from '../story/presents'
import { tell } from './outcome'

/** Giving somebody a present: what A says it will do, what they say, and what there is to see of it from then on. */

/** "Give Bex the toast rack", as long as it is something they have not seen already. */
export function presentLabel(village: Village, save: Save, who: Who): string | null {
  const key = toGive(village, save, who)
  return key === null ? null : `Give ${who} the ${findItem(village, readCopy(key).item).name.toLowerCase()}`
}

/** They have it, or you have it back. Nothing when there is nothing under your arm for them. */
export function presentGiven(village: Village, save: Save, who: Who): Outcome | null {
  const key = toGive(village, save, who)
  const words = presentWords[who]
  if (key === null || !words)
    return null
  const after = givePresent(village, save, who)
  switch (howItSuits(village, who, key)) {
    case 'love': {
      const brings = after.rewards.filter(reward => !save.rewards.includes(reward))
      return { save: after, says: [{ who, words: words.love }, ...tell(...brings.map(reward => presentsBring[reward]!))] }
    }
    case 'wrong-look': return { save: hearWish(village, after, who), says: [{ who, words: WRONG_LOOK[wishOf(village, who)!.in!] }] }
    case 'not-theirs': return { save: after, says: [{ who, words: notTheirs(who, save.giving) }] }
  }
}

/** What they would love, let slip once, when they have nothing else to say. The notebook keeps it. */
export function lettingItSlip(village: Village, save: Save, who: Who): Outcome | null {
  const words = presentWords[who]
  return words && isWorthAsking(village, save, who) ? { save: hearWish(village, save, who), says: [{ who, words: words.hint }] } : null
}

/** On the page of drawings: one out of the box and under your arm, and back again. */
export const presentTaken = (village: Village, save: Save, key: string): Outcome => ({ save: takeAsPresent(village, save, key), says: [] })
export const presentPutBack = (save: Save): Outcome => ({ save: putPresentBack(save), says: [] })

/** A present that has found its place: whose it is, and as the box would call it. */
export interface PresentOut {
  who: Who
  key: string
  room: Room
  on: Thing
}

/** Every present that is out for all to see, and what each of them stands on. */
export function presentsOut(village: Village, save: Save): PresentOut[] {
  return wishers(village).filter(who => hasHadTheirs(save, who)).map((who) => {
    const { design, in: finish } = wishOf(village, who)!
    const { room, on } = presentWords[who]!.stands
    return { who, key: copyKey({ item: design, finish }), room: rooms[room], on: rooms[room].things.find(({ id }) => id === on)! }
  })
}

/** What there is to see of one, for whoever looks at the thing it stands on. */
export function presentOn(village: Village, save: Save, thing: Thing): string[] {
  return presentsOut(village, save).filter(({ on }) => on === thing).map(({ who }) => presentWords[who]!.stands.says)
}
