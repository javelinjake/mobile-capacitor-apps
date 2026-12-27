import type { clocksGame } from '@ld/little-fixing-core'
import type { BigDayPageProps } from '../page-props'
import { ArthursList } from './ArthursList'
import { OneClock } from './OneClock'

/**
 * The Clocks Go Forward: nine clocks, all over the village, and one page for whichever of them you are standing at. A word
 * with Arthur opens his list instead, which is all question marks until you find something.
 */
export function ClocksForwardPage(props: BigDayPageProps) {
  return props.thing ? <OneClock {...props} id={props.thing as clocksGame.AnyClockId} /> : <ArthursList {...props} />
}
