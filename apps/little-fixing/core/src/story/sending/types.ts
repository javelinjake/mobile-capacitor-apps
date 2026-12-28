/** Everything there is to say about one place and its printers. */
export interface FarWords {
  /** How a crate gets there. */
  goes: string
  /** What they would like to make first, and where it has to live. It never names a plastic. */
  would: string
  /** What they did make, for the list under the map: what they had hoped for, and what they got out of anything else. */
  made: { hoped: string, other: string }
  /** The letters: the first thing they made, each way it can go, and then twice more. */
  hoped: string
  other: string
  next: string
  later: string
  /** What the second printer is for. */
  second: string
}
