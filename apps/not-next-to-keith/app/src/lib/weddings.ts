import type { Wedding } from '@ld/not-next-to-keith-core'
import { isArchive, isDaily, weddingFor } from '@ld/not-next-to-keith-core'
import { useEffect, useState } from 'react'

type Pile = () => Promise<Wedding[]>

/** A pile of weddings, fetched once and kept. A failed fetch is forgotten, so the next ask tries again. */
function pile(open: () => Promise<{ default: unknown }>): Pile {
  let opened: Promise<Wedding[]> | null = null
  return () => {
    opened ??= open().then(file => file.default as Wedding[], (error: unknown) => {
      opened = null
      throw error
    })
    return opened
  }
}

const firstTwo = pile(() => import('@ld/not-next-to-keith-core/weddings/first-two.json'))
const archive = pile(() => import('@ld/not-next-to-keith-core/weddings/archive.json'))

/** Add next year's file here when it is made. A year is a separate file, so only the one being played is opened. */
const DAILIES: Record<string, Pile> = {
  2026: pile(() => import('@ld/not-next-to-keith-core/weddings/daily-2026.json')),
  2027: pile(() => import('@ld/not-next-to-keith-core/weddings/daily-2027.json')),
}

/** The day the dailies began. The archive's calendar starts here. */
export const FIRST_DAILY = '2026-12-24'

async function findDaily(day: string): Promise<Wedding> {
  const year = DAILIES[day.slice(0, 4)]
  const dailies = year ? await year() : []
  if (dailies.some(wedding => wedding.id === day))
    return weddingFor(day, dailies, [])
  return weddingFor(day, dailies, await archive())
}

/** Any wedding by its id, or nothing if there is no such wedding. */
export async function findWedding(id: string): Promise<Wedding | undefined> {
  if (isDaily(id))
    return findDaily(id)
  const weddings = isArchive(id) ? await archive() : await firstTwo()
  return weddings.find(wedding => wedding.id === id)
}

export type LookedUp = { state: 'looking' } | { state: 'found', wedding: Wedding } | { state: 'missing' }

/** A wedding for a screen. It is on the phone already, so `looking` is a blink. */
export function useWedding(id: string): LookedUp {
  const [found, setFound] = useState<{ id: string, answer: LookedUp }>({ id, answer: { state: 'looking' } })

  useEffect(() => {
    let wanted = true
    const show = (answer: LookedUp) => {
      if (wanted)
        setFound({ id, answer })
    }
    findWedding(id).then(
      wedding => show(wedding ? { state: 'found', wedding } : { state: 'missing' }),
      () => show({ state: 'missing' }),
    )
    return () => {
      wanted = false
    }
  }, [id])

  return found.id === id ? found.answer : { state: 'looking' }
}
