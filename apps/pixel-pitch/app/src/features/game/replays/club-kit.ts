import type { Kit } from './players'
import { kits } from './players'

// A club's strip in a replay, from its two kit colours: shirt and shade from the first, trim and shorts from the
// second. Two strips too alike to tell apart on a small pitch are kept apart: the defending side changes to its
// second colour, or to a preset strip far from the attackers'.

type Rgb = [number, number, number]

function rgb(hex: string): Rgb | null {
  const match = /^#?([\da-f]{6})$/i.exec(hex.trim())
  if (!match)
    return null
  const value = Number.parseInt(match[1], 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

const hex = ([r, g, b]: Rgb) => `#${[r, g, b].map(part => Math.round(Math.max(0, Math.min(255, part))).toString(16).padStart(2, '0')).join('')}`
const shade = (colour: Rgb, by: number): Rgb => colour.map(part => part * (1 - by)) as Rgb
const tint = (colour: Rgb, by: number): Rgb => colour.map(part => part + (255 - part) * by) as Rgb
const luminance = ([r, g, b]: Rgb) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255

/** How far apart two colours look, 0 (the same) to about 1. */
export function colourDistance(a: string, b: string): number {
  const x = rgb(a)
  const y = rgb(b)
  if (!x || !y)
    return 1
  // Weighted for the eye: green differences show most.
  const [dr, dg, db] = [x[0] - y[0], x[1] - y[1], x[2] - y[2]]
  return Math.sqrt(2 * dr * dr + 4 * dg * dg + 3 * db * db) / (255 * 3)
}

/** A strip from a club's two colours. A colour that cannot be read draws the Blue preset. */
export function clubKit(primary: string, secondary: string): Kit {
  const shirt = rgb(primary)
  const second = rgb(secondary) ?? (shirt ? tint(shirt, 0.85) : null)
  if (!shirt || !second)
    return kits.Blue
  return {
    colours: [hex(shirt), hex(shade(shirt, 0.38)), hex(second), hex(second), hex(shade(second, 0.25))],
    badge: hex(shirt),
    text: luminance(shirt) > 0.6 ? '#0b1028' : 'white',
  }
}

/** Below this the shirts are too alike to tell apart. */
export const CLASH = 0.2

/**
 * The attackers' and defenders' strips, the defenders changed when the two would clash: their second colour as the
 * shirt, or else the preset furthest from the attackers'.
 */
export function matchKits(attacking: Kit, defending: Kit, defendingColours?: { primary: string, secondary: string }): { home: Kit, away: Kit } {
  if (colourDistance(attacking.colours[0], defending.colours[0]) >= CLASH)
    return { home: attacking, away: defending }
  const change = defendingColours ? clubKit(defendingColours.secondary, defendingColours.primary) : null
  if (change && colourDistance(attacking.colours[0], change.colours[0]) >= CLASH)
    return { home: attacking, away: change }
  const furthest = Object.values(kits).reduce((best, kit) => (colourDistance(attacking.colours[0], kit.colours[0]) > colourDistance(attacking.colours[0], best.colours[0]) ? kit : best))
  return { home: attacking, away: furthest }
}
