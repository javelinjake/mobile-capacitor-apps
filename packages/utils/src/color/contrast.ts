/** WCAG 2 contrast maths, for checking that a colour pair can be read before it ships. */

/** `#RGB` or `#RRGGBB` as three 0-255 channels. Null for anything else. */
export function parseHex(hex: string): [number, number, number] | null {
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(hex)
  if (short)
    return [short[1], short[2], short[3]].map(digit => Number.parseInt(digit + digit, 16)) as [number, number, number]
  const long = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex)
  if (long)
    return [long[1], long[2], long[3]].map(pair => Number.parseInt(pair, 16)) as [number, number, number]
  return null
}

/** Relative luminance, 0 (black) to 1 (white). */
export function luminance(hex: string): number {
  const rgb = parseHex(hex)
  if (!rgb)
    throw new Error(`Not a hex colour: ${hex}`)
  const [r, g, b] = rgb.map((channel) => {
    const value = channel / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Contrast ratio of two colours, 1 (the same) to 21 (black on white). Text needs 4.5, large text and controls 3. */
export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}
