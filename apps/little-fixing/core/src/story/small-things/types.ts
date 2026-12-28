/** The line at the bottom while there is something to go to, and what the calendar says once it is done. */
interface Any {
  hint: string
  /** After "You": "found all of Marta’s dragon eggs". */
  did: string
}
/** One line for each that you pick up. The last is when you have them all. */
export interface BlownWords extends Any { found: readonly [string, string, string, string] }
export interface WarmWords extends Any {
  /** What whoever has the flask says as they hand it over. */
  gives: string
  /** Where it has to go, for the line at the bottom. */
  take: string
  hot: string
  cool: string
}
export interface LineWords extends Any {
  label: string
  title: string
  /** What it is, and why it has to be one line. */
  about: string
  done: string
  /** What the squares are before and after, for a screen reader. */
  before: string
  after: string
}
export interface EveningWords extends Any {
  /** What they say when you come in, and when you go. */
  hello: string
  bye: string
}
export interface RattleWords extends Any {
  /** What each thing in the room is called, in the same order as in `small-things.json`. */
  names: readonly string[]
  /** What was wrong with whichever it was. */
  mended: string
}
