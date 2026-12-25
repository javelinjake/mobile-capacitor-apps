/** What the nut looks like. `lime` is tight, `pink` is loose, and `grey` is a wheel nobody is working on. */
export type NutColour = 'lime' | 'pink' | 'grey'

export const NUT_CLASSES: Record<NutColour, string> = { lime: 'fill-lime', pink: 'fill-pink', grey: 'fill-worn' }

const CORNERS = Array.from({ length: 6 }, (_, index) => index * Math.PI / 3)

/** To two places, which is finer than any phone can draw. */
export const round = (value: number) => Math.round(value * 100) / 100

export function hexagon(radius: number): string {
  return `M${CORNERS.map(angle => `${round(Math.cos(angle) * radius)} ${round(Math.sin(angle) * radius)}`).join('L')}Z`
}
