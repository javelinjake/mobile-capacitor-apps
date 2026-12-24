import type { Result, Save, Wedding } from '@ld/not-next-to-keith-core'
import { archiveTitle, coupleNames, currentStreak, isDaily, keithMovesInWords, weddingsRunning } from '@ld/not-next-to-keith-core'
import { dateName } from '../clock'

export interface Caption {
  /** "Priya and Tom, 24 December" */
  title: string
  /** "I moved Keith six times" */
  boast: string
  /** "Not Next to Keith, 13 weddings running" */
  signature: string
}

const GAME_NAME = 'Not Next to Keith'

function whichWedding(wedding: Wedding): string {
  const couple = coupleNames(wedding.couple)
  if (isDaily(wedding.id))
    return `${couple}, ${dateName(wedding.id)}`
  const place = archiveTitle(wedding.id)
  return place ? `${couple}. ${place}` : couple
}

/** The words on the share picture. Nothing in them, or in the picture, says who sat where. */
export function captionFor(wedding: Wedding, result: Result, save: Save, today: string): Caption {
  const streak = isDaily(wedding.id) ? currentStreak(save, today) : 0
  return {
    title: whichWedding(wedding),
    boast: keithMovesInWords(result.keithMoves),
    signature: streak > 0 ? `${GAME_NAME}, ${weddingsRunning(streak)}` : GAME_NAME,
  }
}
