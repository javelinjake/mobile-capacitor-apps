import { makeTrack, roundPoints } from '../src'

/** Harbour Hairpins, as it is saved. */
export const harbourHairpins = { points: roundPoints(makeTrack(2)!.points) }
