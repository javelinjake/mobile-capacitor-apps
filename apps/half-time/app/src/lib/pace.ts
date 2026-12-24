import { isMockBuild } from './build'

/** Slower days run at three-quarter speed, and still count. */
const SLOWER = 0.75

/** How many times faster the playtest tools and the tests run a day. Always 1 for players. */
let playtestPace = 1

export function setPlaytestPace(pace: number) {
  playtestPace = pace
}

export function paceFor({ slower }: { slower: boolean }): number {
  return (slower ? SLOWER : 1) * (isMockBuild ? playtestPace : 1)
}
