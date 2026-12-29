import type { PersonId } from '@ld/flea-market-core'
import type { Mood } from './people'
import { faceOf } from './people'

/** One of the twelve, from the chest up. `isUnmet` is only their shape. */
export function PersonPicture({ who, mood = 'calm', isUnmet = false, className = '' }: { who: PersonId, mood?: Mood, isUnmet?: boolean, className?: string }) {
  return <img src={faceOf(who, mood)} alt="" draggable={false} decoding="sync" className={`pointer-events-none select-none ${isUnmet ? 'unmet' : ''} ${className}`} />
}
