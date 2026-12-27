/** The colours the beach is painted with, by the names they have in assets/beach-colours.css. */
const NAMES = [
  'sand',
  'sand-speck',
  'sand-rise',
  'sand-dip',
  'sand-hollow',
  'sand-damp',
  'sand-wet',
  'wall',
  'wall-side',
  'wall-light',
  'channel',
  'channel-edge',
  'channel-rim',
  'sea-thin',
  'sea-shallow',
  'sea-middle',
  'sea-deep',
  'foam',
  'castle',
  'castle-side',
  'castle-shade',
  'castle-yard',
  'castle-heap',
  'castle-ground',
  'rock',
  'rock-side',
  'rock-light',
  'pole',
  'flag-red',
  'flag-pink',
  'flag-purple',
  'flag-cream',
  'flag-blue',
  'flag-orange',
  'flag-green',
  'scoop-pile',
  'scoop-dig',
  'line',
  'pebble-1',
  'pebble-2',
  'pebble-3',
  'pebble-4',
  'pebble-5',
  'pebble-6',
  'pebble-light',
  'shell-1',
  'shell-2',
  'shell-3',
  'shell-4',
  'shell-5',
  'shell-rib',
  'weed-1',
  'weed-2',
  'weed-3',
  'weed-4',
  'starfish',
  'starfish-dots',
  'print',
  'print-light',
  'litter-shade',
  'panel',
  'go',
] as const

export type Colour = typeof NAMES[number]
export type Palette = Readonly<Record<Colour, string>>

const read = new Map<boolean, Palette>()

/** Reads the theme once for each light, from an element that is there just long enough to be asked. */
export function paletteFor(isNight = false): Palette {
  const known = read.get(isNight)
  if (known)
    return known
  const probe = document.createElement('div')
  if (isNight)
    probe.dataset.light = 'night'
  document.body.append(probe)
  const style = getComputedStyle(probe)
  const palette = Object.fromEntries(NAMES.map(name => [name, style.getPropertyValue(`--color-${name}`).trim()])) as Record<Colour, string>
  probe.remove()
  read.set(isNight, palette)
  return palette
}
