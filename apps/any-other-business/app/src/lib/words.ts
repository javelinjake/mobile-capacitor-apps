const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']

export function numberInWords(count: number): string {
  return NUMBERS[count] ?? String(count)
}

export function capitalised(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** "1 month", "11 months". */
export function counted(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`
}

/** "up 8", "down 12", or "no change". */
export function changeInWords(change: number): string {
  if (change === 0)
    return 'no change'
  return change > 0 ? `up ${change}` : `down ${-change}`
}

/** "February’s", and nothing clever about months that end in s, because none do. */
export function possessive(name: string): string {
  return `${name}’s`
}
