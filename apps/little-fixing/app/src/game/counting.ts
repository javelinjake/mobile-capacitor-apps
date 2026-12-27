import type { Save } from '@ld/little-fixing-core'
import type { Kept } from './kept'
import type { Shown } from './shown'
import type { Count } from '@/lib/counts-list'
import type { Buttons, Prefs } from '@/lib/prefs'
import { find, isDone, NOD_OFF, village } from '@ld/little-fixing-core'

interface Game {
  getShown: () => Shown
  subscribe: (listener: () => void) => () => void
  kept: () => Kept
}

/** Watches a game and counts what happens in it. It changes nothing. The ticket's sale is counted where the store says yes. */
export function countGame({ getShown, subscribe, kept }: Game, count: Count): () => void {
  let before = getShown()
  let hasSeenTicket = before.save.hasTicket
  const minutes = () => Math.round(kept().played / 60)

  function change(was: Save, now: Save) {
    for (const [part, { plastic, isSteady }] of Object.entries(now.fitted)) {
      if (now.fitted[part] === was.fitted[part])
        continue
      if (isDone(village, now, part) && !isDone(village, was, part))
        count('part_fitted', { part, day: now.day, minutes: minutes() })
      // One steadied from the jar is the same one still, and was counted when it went in.
      if (!isSteady && plastic !== find(village, part).plastic)
        count('wrong_plastic', { part, plastic })
    }
    for (const area of now.open.filter(id => !was.open.includes(id)))
      count('area_opened', { area, minutes: minutes() })
    if (now.place !== was.place)
      count('place_bought', { place: now.place, day: now.day })
    if (now.day !== was.day)
      count('day_ended', { day: was.day, minutes: minutes(), how: was.minute >= NOD_OFF - 1 ? 'nodded off' : 'slept' })
  }

  return subscribe(() => {
    const now = getShown()
    if (now.save !== before.save)
      change(before.save, now.save)
    if (now.page?.kind === 'ticket' && !hasSeenTicket) {
      hasSeenTicket = true
      count('ticket_seen', { minutes: minutes() })
    }
    before = now
  })
}

/** Which settings are different, by name. How you walk and how big the buttons are count the same whichever way up. */
export function changedSettings(was: Prefs, now: Prefs): string[] {
  const names = Object.keys(now) as (keyof Prefs)[]
  return [...new Set(names.filter(name => was[name] !== now[name]).flatMap((name) => {
    if (name !== 'upright' && name !== 'sideways')
      return [name]
    return (Object.keys(now[name]) as (keyof Buttons)[]).filter(part => was[name][part] !== now[name][part])
  }))]
}
