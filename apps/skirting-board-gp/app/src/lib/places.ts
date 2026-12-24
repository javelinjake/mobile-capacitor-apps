/**
 * Which row each thing in a short list is shown in, by its id. What is already up keeps its row, what has gone leaves
 * it empty, and what is new takes the first empty one: so taking one away moves nothing under the player's thumb.
 */
export function keepPlaces(before: readonly (number | null)[], ids: readonly number[]): (number | null)[] {
  const places = before.map(id => id !== null && ids.includes(id) ? id : null)
  for (const id of ids) {
    const free = places.indexOf(null)
    if (!places.includes(id) && free >= 0)
      places[free] = id
  }
  return places
}
