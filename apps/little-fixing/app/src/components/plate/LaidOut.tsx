import type { Plate, Save } from '@ld/little-fixing-core'
import { looksOn } from '@ld/little-fixing-core'
import { useMemo } from 'react'
import { PlatePicture } from './PlatePicture'

/** A plate that is waiting its turn, as it will come out: in its finish when it has one, with any lumps there are on the spool. */
export function LaidOut({ save, plate }: { save: Save, plate: Plate }) {
  const things = useMemo(() => {
    const looks = looksOn(save, plate)
    return plate.things.map((thing, index) => ({ ...thing, item: looks[index]! }))
  }, [save, plate])
  return <PlatePicture save={save} kind={plate.kind} madeIn={plate.finish ?? plate.plastic} things={things} />
}
