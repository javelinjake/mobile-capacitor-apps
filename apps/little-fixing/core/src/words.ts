/** Small helps with words that the rules, the maps, the story and the pages all want. */

const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen']

/** The way it starts a sentence: "the gate" is "The gate". */
export const capital = (words: string): string => words.charAt(0).toUpperCase() + words.slice(1)

/** A number the way anybody would say it. Past thirteen it is figures. */
export const inWords = (count: number): string => NUMBERS[count] ?? String(count)
