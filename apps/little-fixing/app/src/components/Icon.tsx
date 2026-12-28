import { ICON_SIZE, iconUrl } from '@/world/art/icons'

/** A picture of a thing, beside its name: 42 points across unless you say how many times the size it was painted. */
export function Icon({ id, times = 3 }: { id: string, times?: number }) {
  return <img src={iconUrl(id)} alt="" width={ICON_SIZE * times} height={ICON_SIZE * times} className="shrink-0" style={{ imageRendering: 'pixelated' }} />
}
