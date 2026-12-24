import type { Wedding } from '@ld/not-next-to-keith-core'
import type { Table } from './use-table'
import { isHintFree, nextHint } from '@ld/not-next-to-keith-core'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { useSave } from '@/lib/save/game'
import { adMode, earnHint } from '@/lib/services/ads'
import { playSound } from '@/lib/sounds/sounds'

/** Nan's hints: which one is showing, and what the next one costs. */
export function useHints(wedding: Wedding, table: Table) {
  const save = useSave()
  const toast = useToast()
  const [open, setOpen] = useState<number | null>(null)
  const [isWaiting, setWaiting] = useState(false)
  const { playing } = table.state
  const next = nextHint(wedding, playing)

  /** With no ads in this build there is nothing to watch, so every hint is free. */
  const isFree = next !== null && (adMode('forHint') === 'none' || isHintFree(save, playing, next))

  function show(hint: number) {
    table.showHint(hint)
    playSound('glass')
    setOpen(hint)
  }

  /** The bulb: the next hint if it is free, or the last one again with the offer of another. */
  function ask() {
    if (next === null)
      toast.push('Nothing to add, love. They’re all where they should be.')
    else if (isFree)
      show(next)
    else
      setOpen(playing.hintsShown.at(-1) ?? null)
  }

  async function askForAnother() {
    if (next === null)
      return
    if (isFree) {
      show(next)
      return
    }
    setWaiting(true)
    const earned = await earnHint()
    setWaiting(false)
    if (earned)
      show(next)
    else
      toast.push('Nan stops talking if you walk off half way through.')
  }

  return {
    open: open === null ? null : wedding.hints[open]!,
    /** What the button for another hint should offer, or nothing when this is the last word on it. */
    another: next === null || next === open ? null : isFree ? 'free' as const : 'ad' as const,
    isWaiting,
    ask,
    askForAnother,
    close: () => setOpen(null),
  }
}
