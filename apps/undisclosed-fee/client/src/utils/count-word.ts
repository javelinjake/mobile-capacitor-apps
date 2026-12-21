const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']

/** A small count as a word to open a sentence with: 5 is "Five". Past ten, the digits. */
export function countWord(count: number): string {
  return WORDS[count] ?? String(count)
}
