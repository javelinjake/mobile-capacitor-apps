import type { Showing } from '../../rules/neat'
import type { Mistake } from '../../rules/types'
import type { Line } from '../types'

/** What you see when you look at one thing you mended, for each way it can come out wrong. */
export type Looks = Partial<Record<Showing, string>>

/** What whoever asked says as it goes in, for the ones that go wrong while they are looking at it. */
export type Says = Partial<Record<Mistake, Line>>
