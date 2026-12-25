/** A new starting number for a practice go. The daily never uses one: its number is its date. */
export const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]!
