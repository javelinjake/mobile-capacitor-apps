import type { FrontPage, PictureId } from '../content/headlines'
import type { RegularId } from '../content/regulars'
import type { Decision, Meter, Motion, Term } from '../types'
import { CONFIG } from '../config'
import { SIDE_STORIES, STORY_PAGES, SWING_PAGES, WEATHER } from '../content/headlines'
import { METERS } from '../types'
import { monthName } from './calendar'
import { decisionsOf, metersBefore } from './minutes'
import { meetingShown, motionById } from './term'

export interface Echo {
  id: string
  month: string
  /** The next meeting, for the button: "On to March". */
  nextMonth: string
  headline: string
  story: string
  picture: PictureId
  /** Who the story is about. */
  regular: RegularId
  side: { title: string, text: string }
  weather: string
}

interface Swing {
  decision: Decision
  meter: Meter
  change: number
}

/** How far each decision of the month moved each meter. */
function swingsOf(term: Term, month: number): Swing[] {
  const first = month * CONFIG.motionsAMonth
  return decisionsOf(term, month).flatMap((decision, index) => {
    const before = metersBefore(term, first + index)
    return METERS.map(meter => ({ decision, meter, change: decision.after[meter] - before[meter] }))
  })
}

/** The month’s biggest swing. The earliest wins a draw. */
export function biggestSwing(term: Term, month: number): Swing {
  return swingsOf(term, month).reduce((biggest, swing) =>
    Math.abs(swing.change) > Math.abs(biggest.change) ? swing : biggest,
  )
}

function pageFor({ decision, meter, change }: Swing, term: Term): FrontPage {
  const story = STORY_PAGES.find(page =>
    page.when.some(when => when.motion === decision.motion && when.side === decision.side),
  )
  if (story)
    return story
  const pages = change >= 0 ? SWING_PAGES[meter].up : SWING_PAGES[meter].down
  return pages[(term.number + term.count) % pages.length]
}

/** Somebody else who spoke that month, for the small story. */
function sideRegular(term: Term, month: number, main: RegularId): RegularId {
  const others = decisionsOf(term, month).map(decision => decision.regular).filter(regular => regular !== main)
  return others[0] ?? main
}

export function echoOf(deck: Motion[], term: Term): Echo {
  const month = meetingShown(term)
  const swing = biggestSwing(term, month)
  const page = pageFor(swing, term)
  const { motion, regular } = swing.decision
  const title = motionById(deck, motion)?.title ?? 'the usual'
  return {
    id: page.id,
    month: monthName(month),
    nextMonth: monthName(month + 1),
    headline: page.headline,
    story: page.story.replace('{title}', title),
    picture: page.picture,
    regular,
    side: SIDE_STORIES[sideRegular(term, month, regular)],
    weather: (WEATHER.find(({ below }) => term.meters.ducks < below) ?? WEATHER[WEATHER.length - 1]).text,
  }
}
