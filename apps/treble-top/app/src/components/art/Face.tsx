import type { LandlordId } from '@ld/treble-top-core'
import { FACES } from './faces'

/** A landlord, on a gold disc. One who hasn’t been beaten is only a shape in the dark. Give it a width and a height. */
export function Face({ landlord, isKnown = true, className = '' }: { landlord: LandlordId, isKnown?: boolean, className?: string }) {
  return (
    <span className={`block shrink-0 overflow-hidden rounded-full ${isKnown ? 'bg-gold' : 'bg-panel'} ${className}`}>
      <img src={FACES[landlord]} alt="" draggable={false} className={`mx-auto mt-[6%] w-[94%] ${isKnown ? '' : 'opacity-60 brightness-50 grayscale'}`} />
    </span>
  )
}
