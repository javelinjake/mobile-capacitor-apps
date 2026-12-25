/** "The harbour" in the middle of a sentence is "the harbour", and "Dov’s chandlery" stays as it is. */
export function inASentence(name: string): string {
  return name.startsWith('The ') || name.startsWith('Your ') ? `${name[0]!.toLowerCase()}${name.slice(1)}` : name
}
