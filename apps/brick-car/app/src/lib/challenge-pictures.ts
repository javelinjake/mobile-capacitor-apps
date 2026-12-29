/** The picture of each challenge, by its id. They are made from the game itself by art/cards/build.mjs. */
const FILES = import.meta.glob<string>('../assets/game/cards/*.webp', { eager: true, query: '?url', import: 'default' })

export const challengePicture = (id: string): string | undefined => FILES[`../assets/game/cards/${id}.webp`]
