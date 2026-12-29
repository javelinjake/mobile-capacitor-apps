import type { PersonId } from '@ld/flea-market-core'

export type Mood = 'calm' | 'cross' | 'pleased'

const FILES = import.meta.glob<string>('../../assets/people/*.svg', { eager: true, query: '?url&no-inline', import: 'default' })

export const faceOf = (who: PersonId, mood: Mood = 'calm') => FILES[`../../assets/people/${who}-${mood}.svg`]!

/** Head to foot, for walking about the hall. */
export const standing = (who: PersonId) => FILES[`../../assets/people/${who}-standing.svg`]!

/** The ones the stall needs the moment somebody turns up or changes their face. */
export const ALL_FACES = Object.entries(FILES).filter(([file]) => !file.includes('standing')).map(([, url]) => url)
