import type { Save } from '@ld/little-fixing-core'
import { farPlaces, hasWritten, sentTo } from '@ld/little-fixing-core'
import { FAR_MAP, farMapUrl, HOME_PIN } from '@/world/art/far-map'

/** How far the middle of a bit of wool hangs down, for how long it is. */
const SAG = 0.14

function wool([x, y]: readonly [number, number]): string {
  const [across, down] = [x + 0.5, y + 0.5]
  const sag = Math.hypot(across - HOME_PIN.x, down - HOME_PIN.y) * SAG
  return `M${HOME_PIN.x} ${HOME_PIN.y}Q${(across + HOME_PIN.x) / 2} ${(down + HOME_PIN.y) / 2 + sag} ${across} ${down}`
}

/** The map: a pin for everywhere that has written, and wool to everywhere with a printer. The last one you sent is tied on as you look. */
export function FarMap({ save, justSent, isCalm }: { save: Save, justSent: string | null, isCalm: boolean }) {
  const written = hasWritten(save)
  const isTied = ({ id }: { id: string }) => sentTo(save, id).length > 0
  const tied = farPlaces.filter(isTied)
  return (
    <svg className="lf-far-map" viewBox={`0 0 ${FAR_MAP.width} ${FAR_MAP.height}`} role="img" aria-label={`Pat’s map, with wool to ${tied.length} of ${farPlaces.length} places.`}>
      <image href={farMapUrl()} width={FAR_MAP.width} height={FAR_MAP.height} />
      {tied.map(({ id, at }) => <path key={id} d={wool(at)} pathLength={1} className="lf-far-wool" data-new={(id === justSent && !isCalm) || undefined} />)}
      {written.map(place => <circle key={place.id} cx={place.at[0] + 0.5} cy={place.at[1] + 0.5} r={1.5} className="lf-far-pin" data-tied={isTied(place) || undefined} />)}
      <rect x={HOME_PIN.x - 2} y={HOME_PIN.y - 2} width={4} height={4} className="lf-far-home" />
    </svg>
  )
}
