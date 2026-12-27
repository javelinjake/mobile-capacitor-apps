import type { Save } from '@ld/little-fixing-core'
import { edgeUrl } from './edge-picture'
import { STRIP } from './line-picture'
import { MAP_SCALE } from './map-layout'
import { mapDress } from './map-picture'

/** The end of the paper, and the way to the story so far. There is always more past it. */
export function MapEdge({ save, onStory }: { save: Save, onStory: () => void }) {
  return (
    <div className="flex flex-col gap-3 pt-3">
      <div className="lf-map" style={{ height: STRIP.height * MAP_SCALE }}>
        <img src={edgeUrl(mapDress(save))} alt="The edge of the map. The railway goes on past it, and out to sea there’s half an island, in pencil." width={STRIP.width * MAP_SCALE} height={STRIP.height * MAP_SCALE} className="lf-map-picture" />
      </div>
      <button type="button" className="btn btn-outline w-full" onClick={onStory}>The story so far</button>
    </div>
  )
}
