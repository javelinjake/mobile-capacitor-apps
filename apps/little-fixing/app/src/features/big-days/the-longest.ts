/** How many are tried. Any more, and it is a lot of page that nobody sees. */
const TRIED = 6

/**
 * The longest few of everything a page will ever say, for room to be kept for all of them. The very longest is not always the
 * tallest: a shorter one with its words in awkward places can take a line more, and then the picture above it would jump.
 */
export function theLongest(lines: readonly string[]): string[] {
  return [...new Set(lines)].sort((one, other) => other.length - one.length).slice(0, TRIED)
}
