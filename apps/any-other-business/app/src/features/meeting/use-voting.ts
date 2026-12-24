import type { Motion, Side, Term } from '@ld/any-other-business-core'
import { currentMotion, MOTIONS } from '@ld/any-other-business-core'
import { useEffect, useState } from 'react'
import { haptics } from '@/lib/haptics'
import { vote } from '@/lib/play'
import { playSound } from '@/lib/sounds/sounds'

/** How long a vote takes to play out: the card goes, the stamp lands and the meters slide. See assets/meeting.css. */
const VOTE_MS = 650
/** The next card slides up behind it. */
const NEXT_CARD_MS = 200

export interface Voted {
  motion: Motion
  /** How many had been decided before it. */
  count: number
  side: Side
  /** Where the card was let go, so it leaves from there. */
  distance: number
}

/**
 * Voting, and the moment after it. The vote is in the save before anything moves, because phones close apps without
 * warning. `voted` is what is still playing out on screen: until it is null again the meeting stays up, even if the
 * vote was the last of the meeting or the end of the term, and a second tap is ignored.
 */
export function useVoting(term: Term | undefined) {
  const [voted, setVoted] = useState<Voted | null>(null)

  useEffect(() => {
    if (!voted)
      return
    const nextCard = window.setTimeout(playSound, NEXT_CARD_MS, 'slide')
    const finished = window.setTimeout(setVoted, VOTE_MS, null)
    return () => {
      window.clearTimeout(nextCard)
      window.clearTimeout(finished)
    }
  }, [voted])

  function cast(side: Side, distance = 0) {
    if (!term || voted)
      return
    setVoted({ motion: currentMotion(MOTIONS, term), count: term.count, side, distance })
    vote(side)
    playSound('stamp')
    haptics.tick('heavy')
  }

  return { voted, cast }
}
