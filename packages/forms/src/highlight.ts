import { foldText } from '@ld/utils/search/fold'

export { foldText }

export interface HighlightPart {
  text: string
  match: boolean
}

/**
 * Splits `label` into the parts that match the words of `query` and the parts that do not, ignoring case and
 * accents. Each word of the query is found wherever it appears in the label; overlapping finds merge.
 */
export function highlightMatches(label: string, query: string): HighlightPart[] {
  const words = foldText(query).split(/\s+/).filter(Boolean)
  if (words.length === 0 || label.length === 0)
    return label ? [{ text: label, match: false }] : []

  // Fold the label one character at a time, remembering which original character each folded one came from, so a
  // match found in the folded text maps back to the original (accented) characters.
  const chars = Array.from(label)
  let folded = ''
  const owner: number[] = []
  chars.forEach((char, index) => {
    const piece = foldText(char)
    folded += piece
    for (let i = 0; i < piece.length; i++)
      owner.push(index)
  })

  const marked = Array.from({ length: chars.length }, () => false)
  for (const word of words) {
    let from = 0
    while (from <= folded.length - word.length) {
      const at = folded.indexOf(word, from)
      if (at === -1)
        break
      for (let i = at; i < at + word.length; i++)
        marked[owner[i] ?? 0] = true
      from = at + word.length
    }
  }

  // A lone combining mark (a decomposed accent) belongs with the letter before it.
  chars.forEach((char, index) => {
    if (index > 0 && foldText(char) === '')
      marked[index] = marked[index - 1] ?? false
  })

  const parts: HighlightPart[] = []
  chars.forEach((char, index) => {
    const match = marked[index] ?? false
    const last = parts.at(-1)
    if (last && last.match === match)
      last.text += char
    else
      parts.push({ text: char, match })
  })
  return parts
}
