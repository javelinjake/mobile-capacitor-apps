// Letters NFD does not split into a base letter and an accent.
const SPECIAL: Record<string, string> = { ø: 'o', ß: 'ss', æ: 'ae', œ: 'oe', ł: 'l', đ: 'd', ð: 'd', þ: 'th', ı: 'i' }

/**
 * Text as a search compares it letter by letter: accents off and lower case, so "Özil" reads "ozil" and "Ødegaard"
 * reads "odegaard". Spaces and punctuation are left alone, so it can fold one character at a time (a highlight maps
 * each folded character back to the original).
 */
export function foldText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[øßæœłđðþı]/g, char => SPECIAL[char] ?? char)
}

/**
 * A name as a search compares it: `foldText`, then hyphens, apostrophes and dots read as spaces, spaces collapsed.
 * "N'Golo Kanté" reads "n golo kante", "Müller-Wohlfahrt" reads "muller wohlfahrt".
 */
export function foldName(text: string): string {
  return foldText(text)
    .replace(/[-‐‑–—'’‘`´.]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
