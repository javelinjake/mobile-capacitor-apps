import type { Echo, Ending, Term } from '@ld/any-other-business-core'
import { FACTS, monthName, monthOf, monthsInTheChair } from '@ld/any-other-business-core'
import { counted } from '../words'

/** The paper itself, on screen and in the picture. */
export const MASTHEAD = 'Dabbling Echo'
export const PRICE = '95p, or free from the bin'

interface SmallStory { title: string, text: string }

/** The words on a front page that gets shared. */
export interface FrontPageWords {
  /** Which joke it was, for counting. */
  id: string
  month: string
  headline: string
  story: string
  small: [SmallStory, SmallStory]
}

export function wordsOfEcho(echo: Echo): FrontPageWords {
  return {
    id: echo.id,
    month: echo.month,
    headline: echo.headline,
    story: echo.story,
    small: [echo.side, { title: 'Weather', text: echo.weather }],
  }
}

/** What this chair leaves behind: the last thing that became true. */
export function leftBehind(term: Term): string {
  const last = term.facts.at(-1)
  return last ? FACTS[last].left : 'Nothing much'
}

/** An ending makes the front page too. The Echo was always going to. */
export function wordsOfEnding(ending: Ending, term: Term): FrontPageWords {
  return {
    id: `ending-${ending.id}`,
    month: monthName(monthOf(Math.max(0, term.count - 1))),
    headline: ending.title,
    story: ending.text,
    small: [
      { title: 'In the chair', text: `${counted(monthsInTheChair(term.count), 'month')}.` },
      { title: 'Left behind', text: `${leftBehind(term)}.` },
    ],
  }
}
