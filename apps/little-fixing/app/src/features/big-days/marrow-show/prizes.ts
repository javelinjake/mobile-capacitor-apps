import type { Helper, Line, marrowGame } from '@ld/little-fixing-core'
import { allMarrow, marrowGame as game, movedAlong, nobodySaw, poppedWords, quietWords, saidWords, whereFitzCame } from '@ld/little-fixing-core'

/** What happens once the rosettes are down, one thing at a time, in the order that it happens. */

export interface Prize {
  line: Line
  /** Who has the red, the blue and the yellow, by now. */
  rosettes: readonly number[]
  /** Something comes off this one. */
  going: number | null
  /** This one is cut in half. */
  cut: number | null
}

export function prizesFor(show: marrowGame.Show, judging: marrowGame.Judging): Prize[] {
  const { rosettes, marked, isSaid } = judging
  const nameOf = (at: number) => show[at]!.who
  const popped = game.poppedIn(show, rosettes)
  const prizes: Prize[] = popped.map(at => ({ line: poppedWords[show[at]!.helped!.how](nameOf(at)), rosettes, going: at, cut: null }))

  // With a piece off one of them there is laughing to be done, and he gets to be second when that is over.
  const right = game.rightOrder(show)
  let now = popped.length > 0 ? right : rosettes
  if (popped.length === 0) {
    now = game.settled(show, rosettes)
    prizes.push({ line: whereFitzCame[game.fitzIs(show, rosettes)], rosettes: now, going: null, cut: null })
    if (now.every(at => right.includes(at)) && now.some((at, place) => right[place] !== at)) {
      now = right
      prizes.push({ line: movedAlong, rosettes: now, going: null, cut: null })
    }
  }

  for (const at of game.helpedIn(show).filter(one => !popped.includes(one))) {
    const who = nameOf(at)
    const isFound = marked.includes(at)
    const line = !isFound ? nobodySaw(who) : isSaid ? saidWords[who as Helper] : quietWords[who as Helper]
    prizes.push({ line, rosettes: now, going: isFound && !isSaid ? null : at, cut: null })
  }
  for (const at of game.wronglySaid(show, judging))
    prizes.push({ line: allMarrow(nameOf(at)), rosettes: now, going: null, cut: at })
  return prizes
}
