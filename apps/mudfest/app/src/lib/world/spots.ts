import type { Weekend } from '@ld/mudfest-core'
import { openMiddle, TROUBLES } from '@ld/mudfest-core'

/** Where to look while a trouble waits for its answer, by its id: whatever it is about is standing there. */
const SPOTS: Record<string, readonly [number, number]> = {
  van: [7.5, 20.6],
  power: [10.4, 3.4],
  dog: [7.5, 3.4],
  farmer: [2.4, 8.6],
  wellies: [7.5, 8],
  sheep: [8, 12],
  gazebo: [2.4, 9],
  wedding: [7.5, 18.2],
  rival: [10.9, 19.8],
  sunburn: [7.5, 7],
}
const ABOUT: Record<string, 'bar' | 'chips' | 'loos'> = { barrel: 'bar', vegan: 'chips', inspector: 'loos', loos: 'loos' }

export function troubleSpot(w: Weekend): readonly [number, number] {
  const id = TROUBLES[w.asking]?.id ?? ''
  const about = ABOUT[id]
  const stall = about && w.stalls.filter(({ type }) => type === about).sort((a, b) => b.line.length - a.line.length)[0]
  if (stall)
    return [stall.gx + 1, stall.gy + 1.4]
  if (id === 'badger') {
    const spot = openMiddle(w)
    return spot ? [spot[0] + 0.5, spot[1] + 0.5] : [7.5, 12]
  }
  return SPOTS[id] ?? [7.5, 10]
}
