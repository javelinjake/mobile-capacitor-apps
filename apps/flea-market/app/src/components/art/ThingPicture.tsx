import type { Thing } from '@ld/flea-market-core'
import { keyOf } from '@ld/flea-market-core'
import { pictureOf } from './things'

/** One of the 36 things. Whatever it is on says its name, so the picture is only a picture. */
export function ThingPicture({ thing, className = '' }: { thing: Thing, className?: string }) {
  return <img src={pictureOf(keyOf(thing))} alt="" draggable={false} decoding="sync" className={`pointer-events-none select-none ${className}`} />
}
