/** The app’s own files, by where each one is under `app/src`: `world/places/quests.ts`, and everything written in it. */
export type AppFiles = Readonly<Record<string, string>>

/** Everything written in a file, or in every file under a folder of that name. Null when there is neither. */
export function wordsIn(files: AppFiles, path: string): string | null {
  const file = files[path] ?? files[`${path}.ts`]
  if (file !== undefined)
    return file
  const inside = Object.keys(files).filter(name => name.startsWith(`${path}/`))
  return inside.length > 0 ? inside.map(name => files[name]).join('\n') : null
}

/** Whether something is called this anywhere in there. A bell is not a bell clapper. */
export const isNamed = (words: string | null, name: string): boolean => words !== null && new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(words)

/** Whether it is in quotes, or has a line of its own in a table: `'step-grips': [` or `sledge: [`. A word in a comment is neither. */
export const isListed = (words: string | null, name: string): boolean => words !== null && new RegExp(`'${name}'|(?<![\\w-])${name}: `).test(words)
