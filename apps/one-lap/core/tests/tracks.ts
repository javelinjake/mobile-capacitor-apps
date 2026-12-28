import { makeTrack, quickLapsOf, roundPoints } from '../src'

const points = roundPoints(makeTrack(2)!.points)

/** Harbour Hairpins, as it is saved. */
export const harbourHairpins = { points, quick: quickLapsOf({ points })! }
