/**
 * Steering and track points are lists of pairs, kept in the database as one flat list: `[[72, 1], [108, -1]]` is saved
 * as `[72, 1, 108, -1]`. Payload copies a row when it changes any part of it, and that copy turns a list inside a list
 * into an object, so sharing a lap would have spoiled its steering.
 */
export const flat = (pairs: ReadonlyArray<readonly [number, number]>): number[] => pairs.flat()

export function pairs<T extends readonly [number, number]>(stored: unknown): T[] {
  const numbers = stored as number[]
  return Array.from({ length: numbers.length / 2 }, (_, i) => [numbers[i * 2], numbers[i * 2 + 1]] as unknown as T)
}
